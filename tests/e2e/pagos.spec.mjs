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
