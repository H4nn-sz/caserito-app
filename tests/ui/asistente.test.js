// Pruebas del asistente: preguntas de cálculo y periodo (src/ui/asistente.js).
const test = require('node:test');
const assert = require('node:assert');
const A = require('../../src/ui/asistente.js');

const calc = t => A.entenderCalculo(t);

test('la pregunta que el asistente respondió mal: 3 galletas a 1 sol, cuestan 2 soles', () => {
  const c = calc('si vendo 3 galletas a 1 sol y me cuesta 2 soles cuanto gano');
  assert.deepEqual({ cantidad: c.cantidad, precio: c.precio, costo: c.costo, faltan: c.faltan }, { cantidad: 3, precio: 1, costo: 2, faltan: [] });
  const g = A.calcularGanancia(c);
  assert.equal(g.ganancia, -3);          // pierde S/ 3
  assert.equal(g.gananciaUnidad, -1);
  assert.equal(g.siCostoEsTotal, 1);     // si los S/ 2 fueran por las 3 juntas, ganaría S/ 1
});

test('montos dichos de varias formas', () => {
  const g = t => { const c = calc(t); return [c.cantidad, c.precio, c.costo]; };
  assert.deepEqual(g('vendo 10 caramelos a 50 céntimos y me cuestan 30 céntimos cuánto gano'), [10, 0.5, 0.3]);
  assert.deepEqual(g('si vendo 2 panes a S/ 0.50 y me cuesta S/ 0.30 cuanto gano'), [2, 0.5, 0.3]);
  assert.deepEqual(g('vendo 5 galletas a 1 sol con 50 y me cuestan 1 sol cuanto gano'), [5, 1.5, 1]);
  assert.deepEqual(g('vendo cuatro chocolates a dos soles y me cuestan un sol cuánto gano'), [4, 2, 1]);
  assert.deepEqual(g('vendo medio kilo de arroz a 3,50 y me cuesta 2,80 cuanto gano'.replace('medio kilo de arroz', '1 bolsa')), [1, 3.5, 2.8]);
});

test('sin cantidad se calcula por unidad y se sabe que no la dijo', () => {
  const c = calc('vendo la galleta a 1 sol y me cuesta 60 centimos cuanto gano');
  assert.equal(c.cantidad, 1); assert.equal(c.cantidadDicha, false);
  assert.equal(A.calcularGanancia(c).ganancia, 0.4);
});

test('si falta un dato lo dice, no inventa', () => {
  assert.deepEqual(calc('vendo 3 galletas a 1 sol cuanto gano').faltan, ['costo']);
  assert.deepEqual(calc('me cuesta 2 soles cuanto gano si vendo 3').faltan, ['precio']);
});

test('lo que no es un cálculo no se toca', () => {
  for (const t of ['cuanto gane este mes', 'que se vende mas', 'quien me debe', 'cuanto gane hoy', 'dame un consejo', 'que tengo que reponer'])
    assert.equal(calc(t), null, t);
});

test('el cálculo es exacto en céntimos', () => {
  const g = A.calcularGanancia({ cantidad: 3, precio: 0.1, costo: 0.05 });
  assert.equal(g.ganancia, 0.15);
  assert.equal(g.ventas, 0.3);
  assert.equal(A.calcularGanancia({ cantidad: 1, precio: 2, costo: 1.6 }).precioSugerido, 2);
});

test('periodo de la pregunta', () => {
  assert.equal(A.periodo('cuanto gane hoy'), 'hoy');
  assert.equal(A.periodo('¿Cuánto gané ayer?'), 'ayer');
  assert.equal(A.periodo('cuanto gane esta semana'), 'semana');
  assert.equal(A.periodo('cuanto gane'), 'mes');
});

test('saluda y agradece, sin confundir un saludo con una pregunta', () => {
  const { charla } = require('../../src/ui/asistente.js');
  assert.strictEqual(charla('hola'), 'saludo');
  assert.strictEqual(charla('¡Hola! ¿Qué tal?'), 'saludo');
  assert.strictEqual(charla('Buenos días, caserito'), 'saludo');
  assert.strictEqual(charla('muchas gracias'), 'gracias');
  assert.strictEqual(charla('chau'), 'despedida');
  assert.strictEqual(charla('¿qué puedes hacer?'), 'capacidades');
  assert.strictEqual(charla('hola, cuánto gané hoy'), null);
});

// ---------- Preguntas generales sin IA ----------
test('las reglas contestan todo el examen de la IA sin usarla', () => {
  for (const [pregunta, orden] of require('../ia/preguntas.json')) assert.strictEqual(A.entenderReglas(pregunta) || 'ninguna', orden, pregunta);
});

test('otras formas de preguntar lo mismo', () => {
  const casos = {
    fiados: ['¿quiénes me deben?', '¿cuánto me falta cobrar?', '¿Cuánto tengo por cobrar?', 'muéstrame las deudas'],
    consejos: ['¿cómo puedo vender más?', '¿cómo hago para ganar más?'],
    menos_vendido: ['¿qué no se mueve?', '¿qué productos no salen?'],
    mas_vendido: ['¿qué se vende más?', '¿qué es lo que más llevan?'],
    reponer: ['¿qué me falta comprar?', '¿qué traigo del mercado?'],
    ganancia: ['¿cómo me va este mes?', '¿cuánto gané ayer?'],
    ventas_hoy: ['¿cuánto vendí hoy?'],
  };
  for (const [orden, lista] of Object.entries(casos)) for (const q of lista) assert.strictEqual(A.entenderReglas(q), orden, q);
});

// ---------- Un producto o un cliente ----------
const { interpretar } = require('../../src/ui/voz.js');
const productos = [
  { id: 'ik1', name: 'Inca Kola', size: '1 L', brand: 'Inca Kola', cat: 'Gaseosas', price: 5 },
  { id: 'ik5', name: 'Inca Kola', size: '500 ml', brand: 'Inca Kola', cat: 'Gaseosas', price: 3.6 },
  { id: 'arroz', name: 'Arroz extra 1 kg', cat: 'Abarrotes', price: 5 },
];
const detalle = q => A.entenderDetalle(q, { productos, clientes: ['Ana', 'Sra. Rosa Pérez', 'Rosa Quispe'], interpretar });

test('pregunta por un producto: existencias, precio o ventas', () => {
  assert.deepEqual(detalle('¿Cuánta Inca Kola de litro me queda?'), { tipo: 'stock', pids: ['ik1'] });
  assert.deepEqual(detalle('¿Cuántas Inca Kola tengo?').pids.sort(), ['ik1', 'ik5']);      // sin tamaño: muestra las dos
  assert.deepEqual(detalle('¿A cuánto vendo el arroz?'), { tipo: 'precio', pids: ['arroz'] });
  assert.deepEqual(detalle('¿Cuánto arroz vendí esta semana?'), { tipo: 'vendido', pids: ['arroz'] });
});

test('lo que no nombra un producto conocido no se adivina', () => {
  for (const q of ['¿cuánto gané hoy?', '¿a cuánto está el dólar?', '¿cuánta plata tengo en la calle?', '¿cuántos productos tengo?',
    '¿cuánto pisco me queda?', '¿qué gaseosa se vende más?', '¿cuánto me queda este mes?']) assert.equal(detalle(q), null, q);
});

test('pregunta por un cliente: solo nombres que están en los fiados', () => {
  assert.deepEqual(detalle('¿cuánto me debe Ana?').clientes, ['Ana']);
  assert.deepEqual(detalle('¿cuánto me debe la señora Rosa Pérez?').clientes, ['Sra. Rosa Pérez']);
  assert.deepEqual(detalle('¿cuánto me debe Rosa?').clientes, ['Sra. Rosa Pérez', 'Rosa Quispe']);   // hay dos: se muestran ambas
  assert.equal(detalle('¿cuánto me debe Pedro?'), null);
  assert.equal(detalle('¿quién me debe?'), null);
});
