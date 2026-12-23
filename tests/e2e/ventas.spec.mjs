// Flujos principales del bodeguero en tamaño celular.
import { test, expect, estado, producto, productoConStock, irA } from './ayuda.mjs';

test('venta en efectivo con vuelto baja el stock', async ({ page }) => {
  const p = await productoConStock(page);
  await irA(page, 'Vender');
  await page.locator(`.prod[data-v="${p.id}"]`).click();
  await page.locator('.cartbar [data-action="checkout"]').click();
  await page.locator('#paid').fill('20');
  await expect(page.locator('#chg')).toContainText(`S/ ${(20 - p.price).toFixed(2)}`);
  await page.locator('#btnConfirm').click();
  await expect(page.locator('#ventaLista')).toBeVisible();
  expect((await producto(page, p.id)).stock).toBe(p.stock - 1);
});

test('si paga menos del total no deja confirmar', async ({ page }) => {
  const p = await productoConStock(page);
  await irA(page, 'Vender');
  await page.locator(`.prod[data-v="${p.id}"]`).click();
  await page.locator('.cartbar [data-action="checkout"]').click();
  await page.locator('#paid').fill('0.5');
  await expect(page.locator('#chg')).toContainText('Falta');
  await expect(page.locator('#btnConfirm')).toBeDisabled();
});

test('Deshacer una venta devuelve el stock y la anula', async ({ page }) => {
  const p = await productoConStock(page);
  const activas = async () => (await estado(page)).sales.filter(s => !s.voided).length;   // anulada, no borrada
  const antes = await activas();
  await irA(page, 'Vender');
  await page.locator(`.prod[data-v="${p.id}"]`).click();
  await page.locator('.cartbar [data-action="checkout"]').click();
  await page.locator('#btnConfirm').click();
  await page.locator('#vkUndo').click();
  const s = await estado(page);
  expect(await activas()).toBe(antes);
  expect(s.products.find(x => x.id === p.id).stock).toBe(p.stock);
});

test('venta fiada queda en el cuaderno y se cobra con "Ya pagó"', async ({ page }) => {
  const p = await productoConStock(page);
  await irA(page, 'Vender');
  await page.locator(`.prod[data-v="${p.id}"]`).click();
  await page.locator('.cartbar [data-action="checkout"]').click();
  await page.locator('.pay[data-m="fiado"]').click();
  await page.locator('#btnConfirm').click();
  await expect(page.locator('#toast')).toContainText('Escribe el nombre');     // sin nombre no se fía
  await page.locator('#cust').fill('Vecina Prueba');
  await page.locator('#btnConfirm').click();
  await page.locator('#vkListo').click();
  await irA(page, 'Inicio');
  await page.locator('.quick [data-action="fiados"], button[data-action="fiados"]').first().click();
  const tarjeta = page.locator('#sheetBody .card', { hasText: 'Vecina Prueba' });
  await expect(tarjeta).toContainText(`S/ ${p.price.toFixed(2)}`);
  await tarjeta.locator('[data-action="pay-fiado"]').click();
  await expect(page.locator('#sheetBody')).not.toContainText('Vecina Prueba');
  const venta = (await estado(page)).sales.find(s => s.customer === 'Vecina Prueba');
  expect(venta.paid).toBe(true);
});

test('registrar mercadería suma al stock', async ({ page }) => {
  const p = await productoConStock(page, 0);
  await page.locator('button[data-action="restock"]').first().click();
  await page.locator('#mP').selectOption(p.id);
  await page.locator('#mQ').fill('12');
  await expect(page.locator('#mHint')).toContainText(`${p.stock + 12}`);
  await page.locator('#fMove button.btn').click();
  expect((await producto(page, p.id)).stock).toBe(p.stock + 12);
});

test('anular una venta devuelve los productos al inventario', async ({ page }) => {
  const p = await productoConStock(page);
  await irA(page, 'Vender');
  await page.locator(`.prod[data-v="${p.id}"]`).click();
  await page.locator('.prod[data-v="' + p.id + '"]').click();
  await page.locator('.cartbar [data-action="checkout"]').click();
  await page.locator('#btnConfirm').click();
  const venta = (await estado(page)).sales.at(-1);
  expect((await producto(page, p.id)).stock).toBe(p.stock - 2);
  await page.locator('#vkListo').click();
  await irA(page, 'Inicio');
  page.once('dialog', d => d.accept());
  await page.locator(`[data-action="sale-detail"][data-v="${venta.id}"]`).click();
  await page.locator('[data-action="void-sale"]').click();
  expect((await producto(page, p.id)).stock).toBe(p.stock);
  expect((await estado(page)).sales.find(s => s.id === venta.id).voided).toBe(true);
});

test('no deja vender más de lo que hay', async ({ page }) => {
  const s = await estado(page);
  const p = s.products.find(x => x.stock > 0 && x.stock <= 3);
  test.skip(!p, 'la demo no tiene un producto con 1 a 3 unidades');
  await irA(page, 'Vender');
  for (let i = 0; i <= p.stock; i++) await page.locator(`.prod[data-v="${p.id}"]`).click();
  await expect(page.locator('#toast')).toContainText(`Solo quedan ${p.stock}`);
});
