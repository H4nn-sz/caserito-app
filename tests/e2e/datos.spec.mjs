// Los datos pasan por la API de src/data/: venta + Deshacer + recarga, datos antiguos, doble toque y errores.
import { test, expect, estado, producto, productoConStock, irA } from './ayuda.mjs';

const armarCobro = async (page, pid) => {
  await irA(page, 'Vender');
  await page.locator(`.prod[data-v="${pid}"]`).click();
  await page.locator('.cartbar [data-action="checkout"]').click();
};
// Escribe "por fuera" de la pantalla, como lo haría otra parte de la app, sin que esta copia se entere
const porFuera = (page, nombre, args) => page.evaluate(([n, a]) => window.CaseritoDatos.crearDatos()[n](a), [nombre, args]);

test('una venta, su Deshacer y la recarga dejan los datos bien', async ({ page }) => {
  const p = await productoConStock(page);
  const antes = await estado(page);

  await armarCobro(page, p.id);
  await page.locator('#btnConfirm').click();
  await expect(page.locator('#ventaLista')).toBeVisible();
  await page.reload();
  let s = await estado(page);
  const venta = s.sales.at(-1);
  expect(venta).toMatchObject({ method: 'efectivo', voided: false, total: p.price, items: [{ pid: p.id, qty: 1, price: p.price, cost: p.cost }] });
  expect((await producto(page, p.id)).stock).toBe(p.stock - 1);
  await expect(page.locator(`[data-action="sale-detail"][data-v="${venta.id}"]`)).toBeVisible();

  await armarCobro(page, p.id);
  await page.locator('#btnConfirm').click();
  await page.locator('#vkUndo').click();
  await expect(page.locator(`.prod[data-v="${p.id}"] .ps`)).toHaveText(`Quedan ${p.stock - 1}`);
  await page.reload();
  s = await estado(page);
  expect(s.sales.length).toBe(antes.sales.length + 2);
  expect(s.sales.at(-1).voided).toBe(true);
  expect(s.sales.filter(x => !x.voided).length).toBe(antes.sales.length + 1);
  expect((await producto(page, p.id)).stock).toBe(p.stock - 1);
  await expect(page.locator(`[data-action="sale-detail"][data-v="${s.sales.at(-1).id}"]`)).toHaveCount(0);
});

test('los datos guardados con el formato anterior se leen sin perder nada', async ({ page }) => {
  // Versión 1: sin `voided`, sin modo ni listas de anulados; con foto propia, campos sueltos y un fiado
  const original = await page.evaluate(() => {
    const ayer = Date.now() - 3600000;
    const foto = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpKGwAAAABJRU5ErkJggg==';
    const viejo = {
      version: 1, shopName: 'Bodega La Esquina', ownerName: 'Julia', campoRaro: 'se conserva',
      products: [
        { id: 'p1', emoji: '🥛', name: 'Leche antigua', cat: 'Lácteos', cost: 3.8, price: 4.5, stock: 7, min: 2, img: foto },
        { id: 'p2', name: 'Pan de la casa', cat: 'Panadería', cost: 0.15, price: 0.2, stock: 40, min: 10 },
      ],
      sales: [
        { id: 's1', ts: ayer, items: [{ pid: 'p1', qty: 2, price: 4.5, cost: 3.8 }], total: 9, method: 'yape' },
        { id: 's2', ts: ayer + 1000, items: [{ pid: 'p2', qty: 10, price: 0.2, cost: 0.15 }], total: 2, method: 'fiado', customer: 'Don Beto', paid: false },
      ],
      moves: [{ id: 'm1', ts: ayer, pid: 'p1', type: 'in', qty: 9, note: 'Compra antigua' }],
      expenses: [{ id: 'g1', ts: ayer, concept: 'Luz vieja', amount: 35.5 }],
    };
    const raw = JSON.stringify(viejo);
    localStorage.setItem('caserito_v1', raw);
    return raw;
  });
  await page.reload();

  await expect(page.locator('#shopName')).toHaveText('Bodega La Esquina');
  await expect(page.locator('.greet b')).toContainText('Julia');
  await expect(page.locator('#view')).toContainText('Luz vieja');
  await expect(page.locator('#view')).toContainText('Te deben S/ 2.00');
  await expect(page.locator('[data-action="sale-detail"]')).toHaveCount(2);
  await irA(page, 'Inventario');
  await expect(page.locator('[data-action="product"][data-v="p1"]')).toContainText('7 und');
  await expect(page.locator('[data-action="product"][data-v="p1"] img')).toHaveAttribute('src', /^data:image\/png/);

  const viejo = JSON.parse(original);
  const nuevo = await estado(page);
  expect(nuevo.version).toBe(2);
  expect(nuevo).toMatchObject({ ...viejo, version: 2, sales: viejo.sales.map(s => ({ ...s, voided: false })) });
  expect(await page.evaluate(() => localStorage.getItem('caserito_v1_respaldo_v1'))).toBe(original);
});

test('un doble toque no registra dos veces la venta, el gasto ni la mercadería', async ({ page }) => {
  const p = await productoConStock(page);
  const antes = await estado(page);
  const dobleToque = sel => page.locator(sel).evaluate(b => { b.click(); b.click(); });

  await armarCobro(page, p.id);
  await dobleToque('#btnConfirm');
  await expect(page.locator('#ventaLista')).toBeVisible();
  await page.locator('#vkListo').click();

  await irA(page, 'Inicio');
  await page.locator('button[data-action="new-expense"]').click();
  await page.locator('#eC').fill('Bolsas');
  await page.locator('#eA').fill('5');
  await dobleToque('#fExp button.btn');
  await expect(page.locator('#toast')).toContainText('anotado');

  await page.locator('button[data-action="restock"]').first().click();
  await page.locator('#mP').selectOption(p.id);
  await page.locator('#mQ').fill('4');
  await dobleToque('#fMove button.btn');
  await expect(page.locator('#toast')).toContainText('+4');

  const s = await estado(page);
  expect(s.sales.length).toBe(antes.sales.length + 1);
  expect(s.expenses.length).toBe(antes.expenses.length + 1);
  expect(s.moves.length).toBe(antes.moves.length + 1);
  expect((await producto(page, p.id)).stock).toBe(p.stock - 1 + 4);
});

test('si no se puede guardar, lo dice y no anuncia la venta', async ({ page }) => {
  const p = await productoConStock(page);
  const antes = await estado(page);
  await armarCobro(page, p.id);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('lleno', 'QuotaExceededError'); }; });
  await page.locator('#btnConfirm').click();
  await expect(page.locator('#toast')).toContainText('no tiene espacio');
  await expect(page.locator('#ventaLista')).toHaveCount(0);
  await expect(page.locator('#sheetWrap')).toBeVisible();                       // la canasta no se pierde
  await expect(page.locator('.cartbar')).toContainText('1 producto');
  expect((await estado(page)).sales.length).toBe(antes.sales.length);
  expect((await producto(page, p.id)).stock).toBe(p.stock);
});

test('Deshacer una anulación sin stock suficiente avisa y no cambia nada', async ({ page }) => {
  const p = await productoConStock(page);
  await armarCobro(page, p.id);
  await page.locator('#btnConfirm').click();
  const venta = (await estado(page)).sales.at(-1);
  await page.locator('#vkListo').click();
  await irA(page, 'Inicio');
  page.once('dialog', d => d.accept());
  await page.locator(`[data-action="sale-detail"][data-v="${venta.id}"]`).click();
  await page.locator('[data-action="void-sale"]').click();
  await expect(page.locator('#toast')).toContainText('Venta anulada');
  await porFuera(page, 'registrarMovimiento', { pid: p.id, type: 'out', qty: p.stock });
  await page.locator('#toast [data-undo]').click();
  await expect(page.locator('#toast')).toContainText('No se puede recuperar la venta');
  expect((await estado(page)).sales.find(s => s.id === venta.id).voided).toBe(true);
  expect((await producto(page, p.id)).stock).toBe(0);
});

test('Deshacer una mercadería que ya salió avisa y no cambia nada', async ({ page }) => {
  const p = await productoConStock(page);
  await page.locator('button[data-action="restock"]').first().click();
  await page.locator('#mP').selectOption(p.id);
  await page.locator('#mQ').fill('3');
  await page.locator('#fMove button.btn').click();
  await porFuera(page, 'registrarMovimiento', { pid: p.id, type: 'out', qty: p.stock + 2 });
  await page.locator('#toast [data-undo]').click();
  await expect(page.locator('#toast')).toContainText('No se puede deshacer');
  expect((await producto(page, p.id)).stock).toBe(1);
});

test('dos pestañas: lo que se vende en una se ve en la otra y no se pisa', async ({ page }) => {
  const p = await productoConStock(page);
  const antes = (await estado(page)).sales.length;
  await irA(page, 'Vender');
  const otra = await page.context().newPage();
  await otra.goto('/');
  await armarCobro(otra, p.id);
  await otra.locator('#btnConfirm').click();
  await expect(page.locator(`.prod[data-v="${p.id}"] .ps`)).toHaveText(`Quedan ${p.stock - 1}`);
  await otra.close();
  await armarCobro(page, p.id);
  await page.locator('#btnConfirm').click();
  expect((await estado(page)).sales.length).toBe(antes + 2);
  expect((await producto(page, p.id)).stock).toBe(p.stock - 2);
});

test('quitar un producto y renombrar una categoría se pueden deshacer', async ({ page }) => {
  const antes = await estado(page);
  const p = antes.products.find(x => x.cat === 'Abarrotes');
  await irA(page, 'Inventario');
  await page.locator(`[data-action="product"][data-v="${p.id}"]`).click();
  await page.locator('[data-action="edit-product"]').click();
  page.once('dialog', d => d.accept());
  await page.locator('#pDel').click();
  await expect(page.locator(`[data-action="product"][data-v="${p.id}"]`)).toHaveCount(0);
  await page.locator('#toast [data-undo]').click();
  await expect(page.locator(`[data-action="product"][data-v="${p.id}"]`)).toHaveCount(1);
  expect((await estado(page)).products.map(x => x.id)).toEqual(antes.products.map(x => x.id));

  await page.locator('[data-action="categories"]').click();
  page.once('dialog', d => d.accept('Despensa'));
  await page.locator('[data-ren="Abarrotes"]').click();
  await expect(page.locator('#sheetBody')).toContainText('Despensa');
  await page.locator('#toast [data-undo]').click();
  await expect(page.locator('#view')).not.toContainText('Despensa');
  expect((await estado(page)).products).toEqual(antes.products);
});

test('editar un producto no pisa el stock que cambió mientras tanto, y el respaldo sale completo', async ({ page }) => {
  const p = await productoConStock(page);
  await irA(page, 'Inventario');
  await page.locator(`[data-action="product"][data-v="${p.id}"]`).click();
  await page.locator('[data-action="edit-product"]').click();
  await porFuera(page, 'registrarMovimiento', { pid: p.id, type: 'out', qty: 1 });
  await page.locator('#pPr').fill('99');
  await page.locator('#fProd button.btn:not(.danger)').click();
  await expect(page.locator('#toast')).toContainText('actualizado');
  expect(await producto(page, p.id)).toMatchObject({ price: 99, stock: p.stock - 1 });

  await page.locator('[aria-label="Ajustes"]').click();
  const descarga = page.waitForEvent('download');
  await page.locator('#stExp').click();
  const flujo = await (await descarga).createReadStream();
  let texto = '';
  for await (const trozo of flujo) texto += trozo;
  expect(JSON.parse(texto)).toEqual(await estado(page));
});

test('empezar desde cero borra todo menos los nombres', async ({ page }) => {
  await page.locator('[aria-label="Ajustes"]').click();
  page.once('dialog', d => d.accept());
  await page.locator('#stEmpty').click();
  await expect(page.locator('#toast')).toContainText('Empieza agregando');
  await page.reload();
  expect(await estado(page)).toMatchObject({ shopName: 'Bodega Doña Rosa', ownerName: 'Rosa', products: [], sales: [], expenses: [], moves: [] });
});
