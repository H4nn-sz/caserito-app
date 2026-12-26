// Los nombres de clientes no viajan, y taparlos no daña montos, fechas ni productos.
const test = require('node:test');
const assert = require('node:assert');
globalThis.window = globalThis;
require('../../src/ia/herramientas.js');
const { apodos, recorrer, sinMarcas } = globalThis.CaseritoHerramientas;
const con = (nombres, productos = []) => apodos(nombres.map(customer => ({ customer })), productos.map(name => ({ name })));
const p = t => `\uE000${t}\uE001`;

test('tapa el nombre completo, sus partes, sin tildes y sin importar mayúsculas', () => {
  const a = con(['Rosa Quispe', 'José Díaz']);
  assert.strictEqual(a.ocultar('¿cuánto me debe ROSA quispe?'), '¿cuánto me debe Cliente 1?');
  assert.strictEqual(a.ocultar('y jose, ¿ya pagó?'), 'y Cliente 2, ¿ya pagó?');
  assert.strictEqual(a.ocultar('rosado'), 'rosado');
  assert.strictEqual(a.mostrar('cliente 2 debe'), 'José Díaz debe');
  assert.strictEqual(con(['Rosa Paz', 'Rosa Luna']).ocultar('rosa debe'), 'Cliente 1 o Cliente 2 debe');
});

test('no daña montos, palabras comunes ni productos', () => {
  const a = con(['Vecina 201', 'Los de la esquina', '3', 'Gloria', 'Cliente nuevo', 'Rosa Paz'], ['Leche Gloria']);
  const r = a.paraIA({ filas: [[p('Vecina 201'), 'S/ 201.50', '3 compras'], [p('3'), 'S/ 1,201.00', p('Adelanto a Rosa Paz')]] });
  assert.deepStrictEqual(r.filas, [['Cliente 1', 'S/ 201.50', '3 compras'], ['Cliente 3', 'S/ 1,201.00', 'Adelanto a Cliente 6']]);
  assert.strictEqual(a.ocultar('los precios de la leche Gloria a S/ 201.50'), 'los precios de la leche Gloria a S/ 201.50');
  assert.strictEqual(a.mostrar(a.ocultar('Rosa Paz')), 'Rosa Paz');
});

test('tapa teléfonos y DNI, y deja fechas, montos y cuentas', () => {
  const a = con([]);
  for (const t of ['987654321', '987 654 321', '987.654.321', '987-654-321', '+51 987 654 321', '45678912', '441-2233', 'llama,987654321']) assert.ok(!/\d{3}/.test(a.ocultar('su numero: ' + t)), t);
  for (const t of ['del 2026-12-01 al 2026-12-26', '15000-1200-3000', 'S/ 1,234,567.00', '26/12/2026 21/12/2026']) assert.strictEqual(a.ocultar(t), t);
});

test('un nombre con comillas no rompe nada', () => {
  const a = con(['María "Mary"']);
  assert.deepStrictEqual(recorrer({ cliente: 'Cliente 1' }, a.mostrar), { cliente: 'María "Mary"' });
  assert.deepStrictEqual(sinMarcas({ filas: [[p('Ana')]] }), { filas: [['Ana']] });
});
