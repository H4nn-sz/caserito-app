const test = require('node:test');
const assert = require('node:assert');
const { validar, INSTRUCCION } = require('../../src/ia/ordenes.js');
const { entenderReglas, periodoNoSoportado } = require('../../src/ui/asistente.js');

const pedido = (cuerpo, cabeceras = {}) => new Request('https://x/entender', { method: 'POST', headers: cabeceras, body: JSON.stringify(cuerpo) });

test('solo se aceptan órdenes conocidas', () => {
  assert.strictEqual(validar('{"orden":"fiados"}'), 'fiados');
  assert.strictEqual(validar('<think>mm {"orden":"x"}</think> {"orden": "reponer"}'), 'reponer');
  for (const mala of ['{"orden":"borrar_todo"}', '{"orden":"toString"}', 'fiados', '', null, '{mal}']) assert.strictEqual(validar(mala), null, String(mala));
  assert.ok(INSTRUCCION.includes('ninguna'));
});

test('las reglas entienden lo de siempre y dejan pasar lo que no', () => {
  assert.strictEqual(entenderReglas('¿Quién me debe?'), 'fiados');
  assert.strictEqual(entenderReglas('¿Qué se vende menos?'), 'menos_vendido');
  assert.strictEqual(entenderReglas('¿A qué hora vendo más?'), 'horas_fuertes');
  assert.strictEqual(entenderReglas('¿Qué gaseosa se vende más?'), 'mas_vendido');
  assert.strictEqual(entenderReglas('¿Cuándo debo reponer?'), 'reponer');
  assert.strictEqual(entenderReglas('¿Qué vecino se hizo el loco con su cuenta?'), null);
  assert.ok(periodoNoSoportado('cuánto gané el mes pasado'));
  assert.ok(!periodoNoSoportado('cuánto gané este mes'));
});

test('el servidor exige código, limita por día y no acepta otros orígenes', async () => {
  const { atender } = await import('../../server/nucleo.mjs');
  const env = { CODIGOS: 'abc123', TOPE_DIARIO: '1', AI: { run: async () => ({ response: '{"orden":"fiados"}' }) } };
  const con = { 'x-caserito-codigo': 'abc123' };
  assert.strictEqual((await atender(pedido({ pregunta: 'hola' }), env)).status, 401);
  assert.strictEqual((await atender(pedido({ pregunta: 'hola' }), { AI: env.AI })).status, 401);   // sin CODIGOS no atiende
  assert.strictEqual((await atender(pedido({ pregunta: 'x'.repeat(301) }, con), env)).status, 400);
  assert.strictEqual((await atender(pedido({ pregunta: 'hola' }, { ...con, origin: 'https://otra.web' }), env)).status, 403);
  const ok = await atender(pedido({ pregunta: 'quien falta pagar' }, con), env);
  assert.deepStrictEqual(await ok.json(), { orden: 'fiados' });
  assert.strictEqual((await atender(pedido({ pregunta: 'otra' }, con), env)).status, 429);
});

test('si un proveedor falla pasa al siguiente; una salida rara es "ninguna"', async () => {
  const { atender } = await import('../../server/nucleo.mjs');
  const env = { SIN_CODIGOS: true, IA_URL: 'http://127.0.0.1:1/v1', AI: { run: async () => ({ response: 'no sé' }) } };
  const r = await atender(pedido({ pregunta: 'hola' }), env);
  assert.deepStrictEqual(await r.json(), { orden: 'ninguna' });
});
