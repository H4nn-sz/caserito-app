// Pantalla del aviso de pagos. La parte nativa se simula; su lector se prueba en Android (ParserPagoTest).
import { test, expect } from './ayuda.mjs';

const abrir = async page => {
  await page.locator('[aria-label="Ajustes"]').click();
  await page.locator('[data-action="aviso-pagos"]').click();
};

test('en la web explica que solo funciona en la app Android', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#sheetBody')).toContainText('app de Android');
});

test('en la app: activar, pedir permiso y ver los pagos', async ({ page }) => {
  await page.evaluate(() => {
    const e = { activado: false, permiso: false, pagos: [{ ts: Date.now(), billetera: 'Yape', nombre: 'Giancarlo <b>', monto: 20, codigo: '296' }], dudosos: [] };
    window.__pedidos = 0;
    window.Capacitor = { Plugins: { Pagos: {
      estado: async () => ({ ...e }),
      activar: async ({ activado }) => { e.activado = activado; return { ...e }; },
      pedirPermiso: async () => { window.__pedidos++; },
      probar: async () => {},
    } } };
  });
  await abrir(page);
  await expect(page.locator('#sheetBody')).toContainText('Desactivado');
  await expect(page.locator('#sheetBody')).toContainText('Giancarlo <b>');   // el nombre se muestra como texto
  await page.locator('#avOn').click();
  await expect(page.locator('#sheetBody')).toContainText('Falta el permiso');
  await page.locator('#avPer').click();
  expect(await page.evaluate(() => window.__pedidos)).toBe(1);
});

test('cuadre del día: confirma, avisa lo que falta y lo que sobra', async ({ page }) => {
  // dos ventas de hoy por Yape; solo de una llegó el aviso, y además llegó un pago sin venta
  await page.evaluate(() => {
    const S = JSON.parse(localStorage.getItem('caserito_v1'));
    const t = Date.now();
    const p = S.products[0];
    const venta = (id, total) => ({ id, ts: t, total, method: 'yape', voided: false, items: [{ pid: p.id, qty: 1, price: total, cost: 1 }] });
    S.sales = [venta('v1', 20), venta('v2', 7.5)];
    localStorage.setItem('caserito_v1', JSON.stringify(S));
    sessionStorage.setItem('t', String(t));
  });
  await page.addInitScript(() => {
    const t = +sessionStorage.getItem('t');
    window.Capacitor = { Plugins: { Pagos: { estado: async () => ({ activado: true, permiso: true, desde: 0, dudosos: [],
      pagos: [{ ts: t, billetera: 'Yape', nombre: 'Giancarlo', monto: 20 }, { ts: t, billetera: 'Yape', nombre: 'Rosa', monto: 3 }] }) } } };
  });
  await page.reload();
  await page.locator('[data-action="cuadre"]').first().click();
  const hoja = page.locator('#sheetBody');
  await expect(hoja).toContainText('Ventas sin aviso de pago (1)');
  await expect(hoja).toContainText('Pagos sin venta anotada (1)');
  await expect(hoja).toContainText('Confirmadas (1)');
  await expect(hoja).toContainText('S/ 27.50');
  await page.locator('#sheetBody [data-action="cuadre"][data-v="1"]').click();
  await expect(hoja).toContainText('No hay ventas ni pagos');
});
