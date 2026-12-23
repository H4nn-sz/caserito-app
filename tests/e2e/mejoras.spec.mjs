// Primer arranque, precios, borrado con Deshacer y bodega vacía.
import { test, expect, estado, irA } from './ayuda.mjs';

const empezarMiBodega = async page => {
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('#bvN').fill('José');
  await page.locator('#bvB').fill('Bodega Prueba');
  await page.locator('#bvMia').click();
  await expect(page.locator('#bienvenida')).toHaveCount(0);
};

test('el primer arranque permite empezar con la bodega vacía, y las pantallas tienen salida', async ({ page }) => {
  await empezarMiBodega(page);
  const s = await estado(page);
  expect([s.shopName, s.ownerName, s.products.length, s.sales.length]).toEqual(['Bodega Prueba', 'José', 0, 0]);
  await page.locator('button[data-action="restock"]').first().click();
  await expect(page.locator('#sheetBody')).toContainText('Primero agrega tus productos');
  await page.locator('[data-action="close-sheet"]').last().click();
  await irA(page, 'Vender');
  await expect(page.locator('#view')).toContainText('Todavía no tienes productos');
  await irA(page, 'Asistente');
  await page.locator('#aiQ').fill('¿A qué hora vendo más?');
  await page.locator('#aiF').press('Enter');
  await expect(page.locator('#chat')).toContainText('Todavía no tengo ventas');
  await page.reload();
  await expect(page.locator('#bienvenida')).toHaveCount(0);
});

test('no guarda precio cero y pregunta si es menor que el costo', async ({ page }) => {
  await empezarMiBodega(page);
  await irA(page, 'Inventario');
  await page.locator('[data-action="add-menu"]').first().click();
  await page.locator('[data-action="new-product"]').click();
  await page.locator('#pN').fill('Arroz');
  await page.locator('#pCo').fill('5');
  await page.locator('#pPr').fill('3');
  await page.locator('#pSt').fill('2');
  page.once('dialog', d => d.dismiss());
  await page.locator('#fProd button.btn.block').first().click();
  expect((await estado(page)).products.length).toBe(0);
  await page.locator('#pPr').fill('0');
  await page.locator('#fProd button.btn.block').first().click();
  expect((await estado(page)).products.length).toBe(0);
});

test('una bienvenida olvidada en otra pestaña no borra lo ya registrado', async ({ page, context }) => {
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('#bvMia')).toBeVisible();
  const otra = await context.newPage();
  await otra.goto('/');
  await otra.locator('#bvDemo').click();
  await expect(page.locator('#bienvenida')).toHaveCount(0);
  expect((await estado(page)).sales.length).toBeGreaterThan(0);
});

test('borrar todo se puede deshacer', async ({ page }) => {
  const antes = await estado(page);
  await page.locator('[data-action="settings"]').click();
  page.once('dialog', d => d.accept());
  await page.locator('#stEmpty').click();
  await expect.poll(async () => (await estado(page)).products.length).toBe(0);
  await page.locator('#toast [data-undo]').click();
  await expect.poll(async () => (await estado(page)).sales.length).toBe(antes.sales.length);
  expect((await estado(page)).products.length).toBe(antes.products.length);
});
