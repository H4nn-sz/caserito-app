// Saludo con nombre, asistente (cálculo de ganancia, periodo, no adivinar), micrófono y modo oscuro.
import { test, expect, estado, irA } from './ayuda.mjs';

const preguntar = async (page, texto) => {
  await page.locator('#aiQ').fill(texto);
  await page.locator('#aiF button[aria-label="Enviar"]').click();
  return page.locator('.msg.bot').last();
};

test('el saludo lleva el nombre de la persona y se cambia en Ajustes', async ({ page }) => {
  await expect(page.locator('.greet b')).toContainText(/Buen(os días|as tardes|as noches), Rosa/);
  await page.locator('button[aria-label="Ajustes"]').click();
  await page.locator('#stO').fill('Giancarlo');
  await page.locator('#stSave').click();
  await expect(page.locator('.greet b')).toContainText(', Giancarlo');
  expect((await estado(page)).ownerName).toBe('Giancarlo');
});

test('el asistente calcula la ganancia de lo que le dices (la pregunta que antes respondía mal)', async ({ page }) => {
  await irA(page, 'Asistente');
  await expect(page.locator('.msg.bot').first()).toContainText('Hola, Rosa');
  const r = await preguntar(page, 'si vendo 3 galletas a 1 sol y me cuesta 2 soles cuanto gano');
  await expect(r).toContainText('Pierdes S/ 3.00');
  await expect(r).toContainText('Vendes: S/ 3.00');
  await expect(r).toContainText('Te cuestan: S/ 6.00');
  await expect(r).toContainText('las 3 juntas, ganarías S/ 1.00');
});

test('la ganancia respeta el periodo y, si falta un dato, lo pide en vez de adivinar', async ({ page }) => {
  await irA(page, 'Asistente');
  await expect(await preguntar(page, 'cuanto gane hoy')).toContainText('Hoy llevas');
  await expect(await preguntar(page, 'cuanto gane esta semana')).toContainText('En los últimos 7 días');
  await expect(await preguntar(page, 'vendo 3 galletas a 1 sol cuanto gano')).toContainText('me falta saber cuánto te cuesta');
  await expect(await preguntar(page, 'cuéntame un chiste')).toContainText('prefiero no adivinar');
});

test('el micrófono del asistente aparece si el celular puede escuchar', async ({ page }) => {
  await irA(page, 'Asistente');
  const hayVoz = await page.evaluate(() => !!(window.SpeechRecognition || window.webkitSpeechRecognition || (window.CaseritoWhisper && window.CaseritoWhisper.descargado())));
  await expect(page.locator('#aiMic')).toHaveCount(hayVoz ? 1 : 0);
});

test('modo oscuro: se elige en Ajustes, cambia los colores y se recuerda', async ({ page }) => {
  const tema = () => page.evaluate(() => document.documentElement.dataset.tema);
  const fondo = () => page.evaluate(() => getComputedStyle(document.querySelector('.phone')).backgroundColor);
  await page.locator('button[aria-label="Ajustes"]').click();
  await page.locator('[data-modo="claro"]').click();
  expect(await tema()).toBe('claro');
  const claro = await fondo();
  await page.locator('[data-modo="oscuro"]').click();
  expect(await tema()).toBe('oscuro');
  expect(await fondo()).not.toBe(claro);
  await expect(page.locator('[data-modo="oscuro"]')).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  expect(await tema()).toBe('oscuro');
  await page.locator('button[aria-label="Ajustes"]').click();
  await page.locator('[data-modo="auto"]').click();
  expect(await page.evaluate(() => localStorage.getItem('caserito_tema'))).toBe('auto');
});

test('con el celular en modo oscuro y preferencia automática, la app sale oscura', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'dark', viewport: { width: 375, height: 812 }, baseURL: 'http://localhost:5175' });
  const page = await ctx.newPage();
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.dataset.tema)).toBe('oscuro');
  await ctx.close();
});
