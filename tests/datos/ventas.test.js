const test = require('node:test');
const assert = require('node:assert/strict');
const { nuevaApi } = require('./ayuda.js');

const stock = (datos, id) => datos.listarProductos().find(p => p.id === id).stock;

test('registrarVenta: congela precio y costo, calcula total y descuenta stock', () => {
  const { datos, leer } = nuevaApi();
  const v = datos.registrarVenta({ items: [{ pid: 'p1', qty: 2 }, { pid: 'p3', qty: 3 }], method: 'yape' });
  assert.match(v.id, /^s/);
  assert.equal(v.ts, 1000);
  assert.equal(v.total, 5.6); // 2×2.50 + 3×0.20
  assert.equal(v.voided, false);
  assert.deepEqual(v.items[0], { pid: 'p1', qty: 2, price: 2.5, cost: 1.8 });
  assert.equal(stock(datos, 'p1'), 8);
  assert.equal(stock(datos, 'p3'), 97);
  assert.equal(leer().sales.length, 1);
  // Cambiar el precio después no cambia la venta.
  datos.guardarProducto({ id: 'p1', price: 3 });
  assert.equal(leer().sales[0].items[0].price, 2.5);
});

test('registrarVenta: total sin errores de flotantes', () => {
  const { datos } = nuevaApi();
  const v = datos.registrarVenta({ items: [{ pid: 'p3', qty: 3 }], method: 'efectivo' });
  assert.equal(v.total, 0.6); // 3 × 0.2 en flotante daría 0.6000000000000001
});

test('registrarVenta: junta líneas repetidas del mismo producto', () => {
  const { datos } = nuevaApi();
  const v = datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }, { pid: 'p1', qty: 2 }], method: 'plin' });
  assert.deepEqual(v.items.map(i => [i.pid, i.qty]), [['p1', 3]]);
  assert.equal(stock(datos, 'p1'), 7);
});

test('registrarVenta: no vende más del stock (ni sumando líneas) y no toca nada si falla', () => {
  const { datos, leer } = nuevaApi();
  assert.throws(() => datos.registrarVenta({ items: [{ pid: 'p2', qty: 4 }], method: 'efectivo' }), { codigo: 'SIN_STOCK' });
  assert.throws(() => datos.registrarVenta({ items: [{ pid: 'p2', qty: 2 }, { pid: 'p2', qty: 2 }], method: 'efectivo' }), { codigo: 'SIN_STOCK' });
  assert.equal(stock(datos, 'p2'), 3);
  assert.equal(leer().sales.length, 0);
});

test('registrarVenta: fiado exige cliente y queda pendiente', () => {
  const { datos } = nuevaApi();
  assert.throws(() => datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'fiado' }), { codigo: 'DATO_INVALIDO' });
  const v = datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'fiado', customer: ' Don Lucho ' });
  assert.equal(v.customer, 'Don Lucho');
  assert.equal(v.paid, false);
});

test('registrarVenta: valida método, items, cantidad y producto', () => {
  const { datos } = nuevaApi();
  assert.throws(() => datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'tarjeta' }), { codigo: 'DATO_INVALIDO' });
  assert.throws(() => datos.registrarVenta({ items: [], method: 'efectivo' }), { codigo: 'DATO_INVALIDO' });
  assert.throws(() => datos.registrarVenta({ items: [{ pid: 'p1', qty: 0 }], method: 'efectivo' }), { codigo: 'DATO_INVALIDO' });
  assert.throws(() => datos.registrarVenta({ items: [{ pid: 'p1', qty: 1.5 }], method: 'efectivo' }), { codigo: 'DATO_INVALIDO' });
  assert.throws(() => datos.registrarVenta({ items: [{ pid: 'nada', qty: 1 }], method: 'efectivo' }), { codigo: 'NO_EXISTE' });
});

test('anularVenta: marca voided (no borra) y devuelve el stock una sola vez', () => {
  const { datos, leer } = nuevaApi();
  const v = datos.registrarVenta({ items: [{ pid: 'p1', qty: 4 }], method: 'efectivo' });
  assert.equal(stock(datos, 'p1'), 6);
  assert.equal(datos.anularVenta(v.id), undefined);
  assert.equal(stock(datos, 'p1'), 10);
  assert.equal(leer().sales.length, 1);
  assert.equal(leer().sales[0].voided, true);
  datos.anularVenta(v.id); // otra vez: no suma de nuevo
  assert.equal(stock(datos, 'p1'), 10);
});

test('anularVenta: venta inexistente da error', () => {
  const { datos } = nuevaApi();
  assert.throws(() => datos.anularVenta('s404'), { codigo: 'NO_EXISTE' });
});

test('cobrarFiado: marca pagado y sale de pendientes', () => {
  const { datos } = nuevaApi();
  const v = datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'fiado', customer: 'Sra. Carmen' });
  assert.equal(datos.fiadosPendientes().length, 1);
  assert.equal(datos.cobrarFiado(v.id), undefined);
  assert.equal(datos.fiadosPendientes().length, 0);
  datos.cobrarFiado(v.id); // repetir no falla
});

test('cobrarFiado: rechaza ventas que no son fiado, anuladas o inexistentes', () => {
  const { datos } = nuevaApi();
  const e = datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'efectivo' });
  assert.throws(() => datos.cobrarFiado(e.id), { codigo: 'NO_ES_FIADO' });
  const f = datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'fiado', customer: 'Kevin' });
  datos.anularVenta(f.id);
  assert.throws(() => datos.cobrarFiado(f.id), { codigo: 'ANULADA' });
  assert.throws(() => datos.cobrarFiado('s404'), { codigo: 'NO_EXISTE' });
});

test('fiadosPendientes: excluye pagados y anulados', () => {
  const { datos } = nuevaApi();
  const a = datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'fiado', customer: 'A' });
  const b = datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'fiado', customer: 'B' });
  datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'fiado', customer: 'C' });
  datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'efectivo' });
  datos.cobrarFiado(a.id);
  datos.anularVenta(b.id);
  assert.deepEqual(datos.fiadosPendientes().map(s => s.customer), ['C']);
});
