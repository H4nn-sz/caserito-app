// Calculadora sin desplazar, orden alfabético, recomendaciones legibles, campanita y mercadería.
import { test, expect, irA } from './ayuda.mjs';

const az = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true });

for (const [w, h] of [[375, 812], [360, 740], [360, 640]]) {
  test(`Calcular entra completo en ${w}×${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await irA(page, 'Calcular');
    const cabe = async nombre => {
      const m = await page.locator('main').evaluate(e => {
        const barra = document.querySelector('.tabbar').getBoundingClientRect().top;
        const fin = Math.max(...[...e.querySelectorAll('.key, .result-box, .calc-screen')].map(x => x.getBoundingClientRect().bottom));
        const teclas = [...e.querySelectorAll('.key')].map(x => x.getBoundingClientRect().height);
        return { sobra: e.scrollHeight - e.clientHeight, bajoLaBarra: Math.round(fin - barra), ancho: e.scrollWidth - e.clientWidth, tecla: teclas.length ? Math.min(...teclas) : 99 };
      });
      expect(m.sobra, nombre + ' ' + JSON.stringify(m)).toBeLessThanOrEqual(0);
      expect(m.bajoLaBarra, nombre).toBeLessThanOrEqual(0);
      expect(m.ancho, nombre).toBeLessThanOrEqual(0);
      expect(m.tecla, nombre).toBeGreaterThanOrEqual(48);
    };
    await cabe('Calculadora');
    await page.locator('[data-v="margen"]').click(); await cabe('Precio: a cuánto lo vendo');
    await page.locator('[data-v="gano"]').click(); await cabe('Precio: cuánto gano');
    await page.locator('[data-v="reparto"]').click(); await cabe('Repartir');
  });
}

test('la calculadora recuerda la última cuenta', async ({ page }) => {
  await irA(page, 'Calcular');
  for (const k of ['5', '+', '3', '=']) await page.locator(`[data-k="${k}"]`).click();
  await expect(page.locator('#cV')).toHaveText('8');
  await expect(page.locator('#cT')).toHaveText('5+3 = 8');
});

test('en "Todas", categorías y productos van de la A a la Z', async ({ page }) => {
  await irA(page, 'Vender');
  const cats = await page.locator('[data-action="pos-cat"]').allTextContents();
  expect(cats[0]).toBe('Todas');
  expect(cats.slice(1)).toEqual(cats.slice(1).sort(az));
  await page.locator('[data-action="pos-cat"]').last().click();
  await expect(page.locator('[data-action="pos-cat"].on')).toBeInViewport({ ratio: 0.9 });
  await page.locator('[data-action="pos-cat"]').first().click();
  for (const g of await page.locator('.pos-grid').all()) {
    const n = await g.locator('.pn').allTextContents();
    expect(n).toEqual([...n].sort(az));
  }
});

test('qué reponer: cada producto con su recomendación', async ({ page }) => {
  await irA(page, 'Asistente');
  await page.locator('[data-action="ask"]', { hasText: 'reponer' }).click();
  await expect(page.locator('.msg.bot').last().locator('.r-t')).toBeInViewport();     // se lee desde el título
  const fila = page.locator('.msg.bot').last().locator('.r-fila').first();
  await expect(fila).toContainText(/(Quedan \d+|Agotado)/);
  await expect(fila).toContainText(/Pide \d+\s*RECOMENDACIÓN/);
});

test('campanita: en la web muestra un ejemplo y lo dice', async ({ page }) => {
  await page.locator('#bell').click();
  await expect(page.locator('#sheetBody')).toContainText('no son pagos reales');
});

test('campanita: cuenta los pagos sin ver, y avisa cuando llega uno', async ({ page }) => {
  await page.evaluate(() => {
    window.__e = { activado: true, permiso: true, desde: 0, dudosos: [], pagos: [{ ts: Date.now() - 60000, billetera: 'Yape', nombre: 'Giancarlo <b>', monto: 20 }] };
    window.Capacitor = { Plugins: { Pagos: { estado: async () => JSON.parse(JSON.stringify(window.__e)) } } };
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('#bellN')).toHaveText('1');
  await page.evaluate(() => {
    window.__e.pagos.unshift({ ts: Date.now(), billetera: 'Plin', nombre: 'Rosa', monto: 7.5 });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('#bellN')).toHaveText('2');
  await expect(page.locator('#toast')).toContainText(/Aviso de Plin · BBVA, .*: Rosa, S\/ 7\.50/);
  await page.locator('#bell').click();
  await expect(page.locator('#sheetBody')).toContainText('Giancarlo <b>');
  await expect(page.locator('#sheetBody')).toContainText('S/ 27.50');
  await expect(page.locator('#bellN')).toBeHidden();
});

test('de "Llegó mercadería" se pasa a "Producto nuevo" y al revés', async ({ page }) => {
  await page.locator('button[data-action="restock"]').first().click();
  await page.locator('#sheetBody [data-action="add-menu"]').click();
  await expect(page.locator('#sheetTitle')).toHaveText('Producto nuevo');
  await page.locator('#sheetBody [data-action="restock"]').click();
  await expect(page.locator('#sheetTitle')).toHaveText('Llegó mercadería');
});

test('campanita: suma todos los pagos del día y no anuncia uno viejo', async ({ page }) => {
  await page.evaluate(() => {
    const t = Date.now(), pago = i => ({ ts: t - i, billetera: 'Yape', nombre: 'Cliente ' + i, monto: 1 });
    window.__e = { activado: true, permiso: true, desde: 0, dudosos: [], pagos: [] };
    window.Capacitor = { Plugins: { Pagos: { estado: async () => window.__e } } };
    document.dispatchEvent(new Event('visibilitychange'));
    setTimeout(() => { window.__e.pagos = [{ ...pago(0), ts: t - 7.2e6 }]; document.dispatchEvent(new Event('visibilitychange')); }, 100);
  });
  await expect(page.locator('#bellN')).toHaveText('1');
  await expect(page.locator('#toast')).toBeHidden();
  await page.evaluate(() => { const t = new Date().setHours(12, 0, 0, 0); window.__e.pagos = Array.from({ length: 80 }, (_, i) => ({ ts: t - i, billetera: 'Yape', nombre: 'C' + i, monto: 1 })); });
  await page.locator('#bell').click();
  await expect(page.locator('#sheetBody')).toContainText('S/ 80.00');
  await expect(page.locator('#sheetBody')).toContainText('y 40 pagos más');
});

test('campanita: si falla la lectura, lo dice', async ({ page }) => {
  await page.evaluate(() => { window.Capacitor = { Plugins: { Pagos: { estado: async () => { throw new Error('x'); } } } }; });
  await page.locator('#bell').click();
  await expect(page.locator('#toast')).toContainText('No se pudieron leer');
});

test('Precio conserva lo escrito al cambiar de pregunta', async ({ page }) => {
  await irA(page, 'Calcular');
  await page.locator('[data-v="margen"]').click();
  await page.locator('#mPack').fill('48');
  await page.locator('[data-v="gano"]').click();
  await page.locator('[data-v="vendo"]').click();
  await expect(page.locator('#mPack')).toHaveValue('48');
});
