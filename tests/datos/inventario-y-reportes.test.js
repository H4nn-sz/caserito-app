const test = require('node:test');
const assert = require('node:assert/strict');
const { nuevaApi } = require('./ayuda.js');

const stock = async (datos, id) => (await datos.listarProductos()).find(p => p.id === id).stock;

test('registrarMovimiento: entrada suma stock y actualiza costo', async () => {
  const { datos, leer } = nuevaApi();
  const m = await datos.registrarMovimiento({ pid: 'p2', type: 'in', qty: 10, note: 'Compra a distribuidor', cost: 4.4 });
  assert.match(m.id, /^m/);
  assert.deepEqual({ ...m, id: 'x' }, { id: 'x', ts: 1000, pid: 'p2', type: 'in', qty: 10, note: 'Compra a distribuidor', prevCost: 4.2, cost: 4.4 });
  assert.equal(await stock(datos, 'p2'), 13);
  assert.equal((await datos.listarProductos({ categoria: 'Abarrotes' }))[0].cost, 4.4);
  assert.equal(leer().moves.length, 1);
});

test('registrarMovimiento: salida resta stock y no deja sacar de más', async () => {
  const { datos } = nuevaApi();
  await datos.registrarMovimiento({ pid: 'p1', type: 'out', qty: 2, note: 'Merma / vencido' });
  assert.equal(await stock(datos, 'p1'), 8);
  await assert.rejects(() => datos.registrarMovimiento({ pid: 'p1', type: 'out', qty: 9, note: '' }), { codigo: 'SIN_STOCK' });
  assert.equal(await stock(datos, 'p1'), 8);
});

test('registrarMovimiento: valida datos', async () => {
  const { datos } = nuevaApi();
  await assert.rejects(() => datos.registrarMovimiento({ pid: 'p404', type: 'in', qty: 1 }), { codigo: 'NO_EXISTE' });
  await assert.rejects(() => datos.registrarMovimiento({ pid: 'p1', type: 'x', qty: 1 }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.registrarMovimiento({ pid: 'p1', type: 'in', qty: 0 }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.registrarMovimiento({ pid: 'p1', type: 'out', qty: 1, cost: 2 }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.registrarMovimiento({ pid: 'p1', type: 'in', qty: 1, cost: -2 }), { codigo: 'DATO_INVALIDO' });
});

test('registrarGasto: guarda con id g… y monto en céntimos', async () => {
  const { datos, leer } = nuevaApi();
  const g = await datos.registrarGasto({ concept: ' Luz ', amount: 135.456 });
  assert.match(g.id, /^g/);
  assert.equal(g.concept, 'Luz');
  assert.equal(g.amount, 135.46);
  assert.equal(leer().expenses.length, 1);
});

test('registrarGasto: valida concepto y monto', async () => {
  const { datos } = nuevaApi();
  await assert.rejects(() => datos.registrarGasto({ concept: '', amount: 10 }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.registrarGasto({ concept: 'Luz', amount: 0 }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.registrarGasto({ concept: 'Luz', amount: '10' }), { codigo: 'DATO_INVALIDO' });
});

async function escenario() {
  const api = nuevaApi();
  const { datos, tiempo } = api;
  tiempo.ahora = 100;
  await datos.registrarVenta({ items: [{ pid: 'p1', qty: 2 }], method: 'efectivo' }); // 5.00, ganancia 1.40
  tiempo.ahora = 200;
  await datos.registrarVenta({ items: [{ pid: 'p3', qty: 10 }], method: 'yape' }); // 2.00, ganancia 0.50
  tiempo.ahora = 250;
  const anulada = await datos.registrarVenta({ items: [{ pid: 'p2', qty: 1 }], method: 'plin' });
  await datos.anularVenta(anulada.id);
  tiempo.ahora = 300;
  await datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'fiado', customer: 'X' }); // 2.50, ganancia 0.70
  tiempo.ahora = 150;
  await datos.registrarGasto({ concept: 'Luz', amount: 1.1 });
  tiempo.ahora = 400;
  await datos.registrarGasto({ concept: 'Agua', amount: 9 });
  return api;
}

test('resumen: fórmulas oficiales, sin anuladas, rango [desde, hasta)', async () => {
  const { datos } = await escenario();
  assert.deepEqual(await datos.resumen({ desde: 0, hasta: 300 }), {
    total: 7, cost: 5.1, profit: 1.9, count: 2, avg: 3.5, gastos: 1.1,
  });
  // Sin rango = todo
  assert.deepEqual(await datos.resumen(), { total: 9.5, cost: 6.9, profit: 2.6, count: 3, avg: 3.17, gastos: 10.1 });
});

test('resumen: periodo vacío da ceros', async () => {
  const { datos } = await escenario();
  assert.deepEqual(await datos.resumen({ desde: 5000, hasta: 6000 }), { total: 0, cost: 0, profit: 0, count: 0, avg: 0, gastos: 0 });
});

test('estadisticasProductos: por producto, sin anuladas', async () => {
  const { datos } = await escenario();
  const r = Object.fromEntries((await datos.estadisticasProductos({ desde: 0, hasta: 1000 })).map(x => [x.producto.id, x]));
  assert.equal(Object.keys(r).length, 4);
  assert.deepEqual([r.p1.qty, r.p1.total, r.p1.profit], [3, 7.5, 2.1]);
  assert.deepEqual([r.p3.qty, r.p3.total, r.p3.profit], [10, 2, 0.5]);
  assert.deepEqual([r.p2.qty, r.p2.total, r.p2.profit], [0, 0, 0]); // su venta fue anulada
  assert.equal(r.p1.producto.name, 'Gaseosa 500 ml');
});

test('persistencia: otra instancia sobre el mismo almacén ve los cambios', async () => {
  const { storage, datos } = await escenario();
  const { crearDatos } = require('../../src/data/datos.js');
  const otra = crearDatos({ storage, semilla: () => { throw new Error('no debe usarse'); } });
  assert.deepEqual(await otra.resumen(), await datos.resumen());
});
