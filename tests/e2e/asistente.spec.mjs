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

// Servidor de IA de mentira: responde en orden lo que le digan y guarda lo que recibió
const activarIA = async (page, respuestas) => {
  const recibidos = [];
  await page.route('http://localhost:8787/conversar', r => { recibidos.push(r.request().postDataJSON()); const x = respuestas.shift(); return r.fulfill({ ...(x.status ? { status: x.status, json: { error: x.error } } : { json: x }), headers: { 'access-control-allow-origin': '*' } }); });
  await page.evaluate(() => localStorage.setItem('caserito_ia', JSON.stringify({ url: 'http://localhost:8787', codigo: '', acepto: true })));
  await page.reload();
  await irA(page, 'Asistente');
  return recibidos;
};
const pide = (nombre, args = {}) => ({ llamadas: [{ id: 'a', nombre, args }] });

test('la IA no se activa sin aceptar qué se envía', async ({ page }) => {
  await page.locator('button[aria-label="Ajustes"]').click();
  await page.getByText('Asistente con IA').click();
  await page.locator('#stIaU').fill('http://localhost:8787');
  await page.locator('#stIaOk').click();
  await expect(page.locator('#toast')).toContainText('marca la casilla');
  expect(await page.evaluate(() => window.CaseritoIA.activa())).toBe(false);
  await page.locator('#stIaA').check();
  await page.locator('#stIaOk').click();
  await expect(page.locator('#toast')).toContainText('IA activada');
  expect(await page.evaluate(() => window.CaseritoIA.activa())).toBe(true);
});

test('la IA conversa con los datos de la app, sin recibir nombres de clientes', async ({ page }) => {
  const s = await estado(page);
  const por = {}; s.sales.filter(v => v.method === 'fiado' && !v.paid && !v.voided).forEach(v => { por[v.customer] = (por[v.customer] || 0) + v.total; });
  const [cliente, debe] = Object.entries(por).sort((a, b) => b[1] - a[1])[0];
  const respuestas = [pide('fiados')];
  const rec = await activarIA(page, respuestas);
  respuestas.push({ texto: `**Cliente 1** es quien debe. <img src=x onerror=alert(1)>` });
  const r = await preguntar(page, `¿y ${cliente} ya me pagó? su cel es 987 654 321`);
  await expect(r).toContainText('es quien debe. <img');               // el HTML de la IA no se ejecuta
  const todo = JSON.stringify(rec);
  for (const n of Object.keys(por)) expect(todo).not.toContain(n);
  expect(todo).not.toContain('987');
  const datos = JSON.parse(rec[1].mensajes.at(-1).content);
  expect(datos.filas[0][0]).toMatch(/^Cliente \d+$/);
  expect(datos.filas[0][1]).toBe('S/ ' + debe.toFixed(2));
  await expect(r).not.toContainText('Cliente 1');
});

test('si la IA dice una cifra que no salió de los datos, se muestran los datos y no su texto', async ({ page }) => {
  await activarIA(page, [pide('que_reponer'), { texto: 'Pide 987 de todo, te costará S/ 98,765.00' }]);
  const r = await preguntar(page, 'dime qué me conviene traer del mayorista');
  await expect(r).toContainText('No pude comprobar una cifra');
  await expect(r).toContainText('Qué reponer');
  await expect(r).not.toContainText('98,765');
});

test('todas las consultas funcionan, y las raras devuelven un error y no rompen nada', async ({ page }) => {
  const f = new Date(), hoy = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`, R = { desde: hoy.slice(0, 8) + '01', hasta: hoy };
  const l = [['resumen', R], ['productos_vendidos', { ...R, orden: 'mas' }], ['productos_vendidos', { ...R, orden: 'menos', categoria: 'gaseosas' }], ['buscar_producto', { texto: 'coca cola' }], ['inventario', { filtro: 'resumen' }], ['inventario', { filtro: 'poca_ganancia' }], ['que_reponer', {}], ['fiados', {}],
    ['horas_fuertes', {}], ['ventas', R], ['gastos', R], ['entradas_salidas', R], ['calcular', { expresion: '3*(2.5-1)' }], ['abrir_pantalla', { pantalla: 'fiados' }],
    ['calcular', { expresion: 'alert(1)' }], ['resumen', { desde: 'ayer', hasta: 'hoy' }], ['constructor', {}], ['abrir_pantalla', { pantalla: 'x' }]].map(([nombre, args], i) => ({ id: 'i' + i, nombre, args }));
  const rec = await activarIA(page, [{ llamadas: l.slice(0, 5) }, { llamadas: l.slice(5, 10) }, { llamadas: l.slice(10, 15) }, { llamadas: l.slice(15) }, { texto: 'Listo' }]);
  const antes = await estado(page);
  const r = await preguntar(page, 'cuéntame todo sobre mi tienda');
  await expect(r).toContainText('Listo');
  const res = rec.at(-1).mensajes.filter(m => m.role === 'tool').map(m => JSON.parse(m.content));
  expect(res).toHaveLength(18);
  res.slice(0, 14).forEach((x, i) => { expect(x.error, l[i].nombre).toBeUndefined(); expect(x.titulo).toBeTruthy(); });
  expect(res[3].filas.length).toBeGreaterThan(0);
  expect(res[12].filas[0][1]).toBe('4.5');
  res.slice(14).forEach(x => expect(x.error).toBeTruthy());
  expect(await estado(page)).toEqual(antes);                          // preguntar no cambia nada
  await r.getByRole('button', { name: 'Ver fiados' }).click();
  await expect(page.locator('#sheetTitle')).toContainText('iado');
});

test('internet: solo si se lo piden, viaja solo la pregunta y se ven las fuentes', async ({ page }) => {
  const rec = await activarIA(page, [{ texto: 'Es el **1 de enero**.', fuentes: [{ titulo: 'Feriados', url: 'https://www.gob.pe/f' }, { titulo: 'malo', url: 'javascript:alert(1)' }] }, { texto: 'Hola' }]);
  await page.locator('#aiWeb').click();
  await expect(page.locator('#aiWeb')).toHaveAttribute('aria-pressed', 'true');
  const r = await preguntar(page, '¿cuál es el próximo feriado?');
  await expect(r).toContainText('verifica antes de decidir');
  await expect(r.locator('a')).toHaveCount(1);
  await expect(r.locator('a')).toHaveAttribute('href', 'https://www.gob.pe/f');
  expect(rec[0]).toEqual({ internet: true, pregunta: '¿cuál es el próximo feriado?' });
  await expect(page.locator('#aiWeb')).toHaveAttribute('aria-pressed', 'false');      // vale para una sola pregunta
  await preguntar(page, '¿y qué me aconsejas hacer ese día?');
  await expect.poll(() => rec.length).toBe(2);
  expect(rec[1].internet).toBeUndefined();
});

test('a internet no va el nombre de un cliente, y "gasté en internet" es una pregunta del negocio', async ({ page }) => {
  const cliente = (await estado(page)).sales.find(v => v.customer && v.customer.length > 4).customer;
  const rec = await activarIA(page, [{ texto: 'Mira tus gastos.' }]);
  await page.locator('#aiWeb').click();
  await expect(await preguntar(page, `¿quién es ${cliente}?`)).toContainText('no lo mando a internet');
  expect(rec).toHaveLength(0);
  await expect(await preguntar(page, '¿en qué gasté más, en luz o en internet?')).toContainText('Mira tus gastos');
  expect(rec[0].internet).toBeUndefined();
});

test('si la IA falla o se acaba el cupo, lo dice y responden las reglas', async ({ page }) => {
  await activarIA(page, [{ status: 429, error: 'cupo' }, { status: 502, error: 'ia' }, { texto: '' }]);
  const r = await preguntar(page, '¿quién me debe?');
  await expect(r).toContainText('se acabaron las preguntas con IA');
  await expect(r).toContainText('Te deben S/');
  await expect(await preguntar(page, 'cuéntame un chiste')).toContainText('No pude conectar con la IA');
  await expect(await preguntar(page, 'cuéntame otro chiste')).toContainText('No pude conectar con la IA');
});

test('si saludas, te saluda', async ({ page }) => {
  await irA(page, 'Asistente');
  await expect(await preguntar(page, 'hola')).toContainText('¡Hola, Rosa! ¿Qué quieres saber de tu bodega?');
});
