// Dictar venta (escrita), escáner (código escrito) y WhatsApp.
import { test, expect, estado, irA } from './ayuda.mjs';

test('Dictar venta escrita arma la canasta y precarga el fiado', async ({ page }) => {
  await irA(page, 'Vender');
  await page.locator('[data-action="voice"]').click();
  await page.locator('#vzIn').fill('dos Inca Kola de litro y un sol de pan, fiado a la señora Carmen');
  await page.locator('#vzOk').click();
  await expect(page.locator('#vzRes')).toContainText('Inca Kola 1 L');
  await expect(page.locator('#vzRes')).toContainText('Pan francés');
  await page.locator('#vzPay').click();
  await expect(page.locator('.pay[data-m="fiado"]')).toHaveClass(/on/);
  await expect(page.locator('#cust')).toHaveValue('Sra. Carmen');
});

test('escanear (código escrito) suma el producto a la canasta', async ({ page }) => {
  const p = (await estado(page)).products.find(x => x.barcode && x.stock > 2);
  await irA(page, 'Vender');
  await page.locator('[data-action="scan"][data-v="vender"]').click();
  await page.locator('#scIn').fill(p.barcode);
  await page.locator('#scF button').click();
  await expect(page.locator('#scRes')).toContainText(p.name);
  await page.locator('#scListo').click();
  await expect(page.locator('.cartbar')).toContainText('1 producto');
});

test('escanear un código del catálogo que no está en la lista ofrece agregarlo', async ({ page }) => {
  const s = await estado(page);
  const enLista = new Set(s.products.map(p => p.sku));
  const c = await page.evaluate(ids => window.CASERITO_CATALOGO.find(c => c.barcode && !ids.includes(c.sku)), [...enLista]);
  await irA(page, 'Inventario');
  await page.locator('[data-action="scan"][data-v="inventario"]').click();
  await page.locator('#scIn').fill(c.barcode);
  await page.locator('#scF button').click();
  await expect(page.locator('#scRes')).toContainText(c.name);
  await page.locator('#scAdd').click();
  await expect(page.locator('#sheetTitle')).toHaveText('Llegó mercadería');
  expect((await estado(page)).products.some(p => p.sku === c.sku)).toBe(true);
});

test('código desconocido ofrece crear el producto con ese código', async ({ page }) => {
  await irA(page, 'Inventario');
  await page.locator('[data-action="scan"][data-v="inventario"]').click();
  await page.locator('#scIn').fill('7750000000001');
  await page.locator('#scF button').click();
  await page.locator('#scNew').click();
  await expect(page.locator('#pBar')).toHaveValue('7750000000001');
});

test('después de vender se puede mandar la nota por WhatsApp', async ({ page }) => {
  await page.evaluate(() => { window.__wa = []; window.open = u => { window.__wa.push(u); return null; }; });
  const p = (await estado(page)).products.find(x => x.stock > 2 && x.price < 15);
  await irA(page, 'Vender');
  await page.locator(`.prod[data-v="${p.id}"]`).click();
  await page.locator('.cartbar [data-action="checkout"]').click();
  await page.locator('#btnConfirm').click();
  await page.locator('#vkWa').click();
  const url = (await page.evaluate(() => window.__wa))[0];
  expect(url).toMatch(/^https:\/\/wa\.me\/\?text=/);
  const texto = decodeURIComponent(url.split('text=')[1]);
  expect(texto).toContain(p.name);
  expect(texto).toContain('No es boleta');
});

test('recordar deuda arma un mensaje editable con el total', async ({ page }) => {
  await page.evaluate(() => { window.__wa = []; window.open = u => { window.__wa.push(u); return null; }; });
  await page.locator('button[data-action="fiados"]').first().click();
  const primera = page.locator('#sheetBody .card').first();
  const total = (await primera.locator('.row b.num').textContent()).trim();
  await primera.locator('[data-action="wa-fiado"]').click();
  await expect(page.locator('#waTxt')).toContainText(total);
  await page.locator('#waTxt').fill('Hola, ¿pasas mañana? Gracias');
  await page.locator('#waGo').click();
  const url = (await page.evaluate(() => window.__wa))[0];
  expect(decodeURIComponent(url.split('text=')[1])).toBe('Hola, ¿pasas mañana? Gracias');
});

test('el catálogo tiene aguas: se eligen por sección y entran en su categoría', async ({ page }) => {
  await irA(page, 'Inventario');
  await page.locator('[data-action="catalog"]').first().click();
  await page.locator('[data-c="Aguas"]').click();
  await expect(page.locator('#ctB [data-b="Inca Kola"]')).toHaveCount(0);
  await page.locator('#ctB [data-b="San Mateo"]').click();
  await page.locator('[data-sku="agua-san-mateo-sin-gas-600-ml"]').click();
  await expect.poll(async () => (await estado(page)).products.find(p => p.sku === 'agua-san-mateo-sin-gas-600-ml')?.cat).toBe('Aguas');
});

test('el buscador del catálogo no pide tildes ni orden exacto', async ({ page }) => {
  await irA(page, 'Inventario');
  await page.locator('[data-action="catalog"]').first().click();
  for (const q of ['bidon', 'limon cielo', 'san luis 2,5 litros']) {
    await page.locator('#ctQ').fill(q);
    await expect(page.locator('#ctL [data-sku]').first()).toBeVisible();
  }
});
