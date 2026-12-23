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

test('con la IA activada, lo que las reglas no entienden se consulta y la app calcula la respuesta', async ({ page }) => {
  const enviados = [];
  await page.route('http://localhost:8787/entender', r => { enviados.push(r.request().postDataJSON()); return r.fulfill({ json: { orden: 'fiados' }, headers: { 'access-control-allow-origin': '*' } }); });
  await page.locator('button[aria-label="Ajustes"]').click();
  await page.getByText('Asistente con IA').click();
  await page.locator('#stIaU').fill('http://localhost:8787');
  await page.locator('#stIaOk').click();
  await irA(page, 'Asistente');
  await expect(await preguntar(page, 'cuánto gané hoy')).toContainText('Hoy llevas');
  const r = await preguntar(page, '¿Qué vecino se hizo el loco con su cuenta?');
  await expect(r).toContainText('Entendí que preguntas por tus fiados');
  await expect(r).toContainText('Te deben S/');
  expect(enviados).toEqual([{ pregunta: '¿Qué vecino se hizo el loco con su cuenta?' }]);
});

test('si la IA responde mal, lo dice y no inventa', async ({ page }) => {
  await page.route('http://localhost:8787/entender', r => r.fulfill({ body: 'respuesta rota', headers: { 'access-control-allow-origin': '*' } }));
  await page.evaluate(() => localStorage.setItem('caserito_ia', JSON.stringify({ url: 'http://localhost:8787', codigo: '' })));
  await page.reload();
  await irA(page, 'Asistente');
  await expect(await preguntar(page, 'cuéntame un chiste')).toContainText('No pude conectar con la IA');
});

test('si saludas, te saluda', async ({ page }) => {
  await irA(page, 'Asistente');
  await expect(await preguntar(page, 'hola')).toContainText('¡Hola, Rosa! ¿Qué quieres saber de tu bodega?');
});

test('contesta por un producto y por un cliente con los datos del celular', async ({ page }) => {
  const s = await estado(page);
  const p = s.products.find(x => x.sku === 'ik-1l');
  const deben = {};
  for (const v of s.sales) if (v.method === 'fiado' && !v.paid) deben[v.customer] = (deben[v.customer] || 0) + Math.round(v.total * 100);
  const [cliente, monto] = Object.entries(deben)[0];
  await irA(page, 'Asistente');
  await expect(await preguntar(page, '¿cuánta Inca Kola de litro me queda?')).toContainText(`Inca Kola 1 L: te quedan ${p.stock}`);
  await expect(await preguntar(page, '¿a cuánto vendo la Inca Kola de litro?')).toContainText(`S/ ${p.price.toFixed(2)}`);
  await expect(await preguntar(page, `¿cuánto me debe ${cliente}?`)).toContainText(`${cliente} te debe S/ ${(monto / 100).toFixed(2)}`);
});
