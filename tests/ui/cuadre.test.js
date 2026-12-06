// Cuadre de Yape/Plin (src/ui/cuadre.js).
const test = require('node:test');
const assert = require('node:assert');
const { cuadrar } = require('../../src/ui/cuadre.js');

const H = 3600000, M = 60000;
const dia = { desde: 0, hasta: 24 * H };
const venta = (id, ts, total, method = 'yape', extra = {}) => ({ id, ts, total, method, ...extra });
const pago = (ts, monto, billetera = 'Yape') => ({ ts, monto, billetera, nombre: 'Vecino' });

test('empareja por monto, billetera y hora cercana', () => {
  const r = cuadrar([venta('a', 10 * H, 20)], [pago(10 * H - 2 * M, 20)], dia);
  assert.equal(r.ok.length, 1);
  assert.equal(r.sinPago.length + r.sinVenta.length, 0);
});

test('un solo yapeo no confirma dos ventas iguales', () => {
  const r = cuadrar([venta('a', 10 * H, 5), venta('b', 10 * H + 10 * M, 5)], [pago(10 * H + 9 * M, 5)], dia);
  assert.deepEqual(r.ok.map(x => x.venta.id), ['b']);          // la más cercana
  assert.deepEqual(r.sinPago.map(v => v.id), ['a']);
});

test('otro monto, otra billetera o muy lejos en el tiempo no cuadra', () => {
  const r = cuadrar([venta('a', 10 * H, 20)], [pago(10 * H, 2), pago(10 * H, 20, 'Plin'), pago(12 * H, 20)], dia);
  assert.equal(r.ok.length, 0);
  assert.equal(r.sinPago.length, 1);
  assert.equal(r.sinVenta.length, 3);
});

test('efectivo, fiado, anuladas y otros días no cuentan', () => {
  const r = cuadrar([venta('e', H, 5, 'efectivo'), venta('f', H, 5, 'fiado'), venta('x', H, 5, 'yape', { voided: true }), venta('m', 30 * H, 5)], [], dia);
  assert.equal(r.sinPago.length, 0);
  assert.equal(r.totales.anotado, 0);
});

test('ventas anteriores a activar los avisos no se acusan', () => {
  const r = cuadrar([venta('a', H, 5), venta('b', 5 * H, 7)], [], { ...dia, vigiladoDesde: 3 * H });
  assert.deepEqual(r.sinComprobar.map(v => v.id), ['a']);
  assert.deepEqual(r.sinPago.map(v => v.id), ['b']);
});

test('los totales no arrastran errores de decimales', () => {
  const r = cuadrar([venta('a', H, 0.1), venta('b', H, 0.2)], [pago(H, 0.1), pago(H, 0.2)], dia);
  assert.deepEqual(r.totales, { anotado: 0.3, llegado: 0.3, confirmado: 0.3 });
});
