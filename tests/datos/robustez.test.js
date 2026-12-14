// Casos borde encontrados en la revisión del PR #1.
const test = require('node:test');
const assert = require('node:assert/strict');
const { crearDatos } = require('../../src/data/datos.js');
const { almacenFalso, estadoBase, nuevaApi } = require('./ayuda.js');

const stock = async (datos, id) => (await datos.listarProductos()).find(p => p.id === id).stock;

test('almacén lleno: la venta falla con SIN_ESPACIO y no queda nada a medias', async () => {
  const { datos, storage, leer } = nuevaApi();
  await datos.listarProductos(); // carga inicial
  const setItem = storage.setItem;
  storage.setItem = () => { throw new Error('QuotaExceededError'); };
  await assert.rejects(() => datos.registrarVenta({ items: [{ pid: 'p1', qty: 2 }], method: 'efectivo' }),
    { name: 'ErrorDatos', codigo: 'SIN_ESPACIO' });
  storage.setItem = setItem;
  assert.equal(await stock(datos, 'p1'), 10);
  // Al reintentar se guarda UNA sola venta.
  await datos.registrarVenta({ items: [{ pid: 'p1', qty: 2 }], method: 'efectivo' });
  assert.equal(leer().sales.length, 1);
  assert.equal(await stock(datos, 'p1'), 8);
});

test('dos instancias sobre el mismo almacén no se pisan', async () => {
  const storage = almacenFalso();
  const a = crearDatos({ storage, semilla: estadoBase });
  const b = crearDatos({ storage, semilla: estadoBase });
  await b.listarProductos(); // B ya tenía el estado en memoria
  await a.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'efectivo' });
  await b.registrarGasto({ concept: 'Luz', amount: 10 });
  const guardado = JSON.parse(storage.getItem('caserito_v1'));
  assert.equal(guardado.sales.length, 1);
  assert.equal(guardado.expenses.length, 1);
  assert.equal(await stock(b, 'p1'), 9);
});

test('null en parámetros opcionales no rompe', async () => {
  const { datos } = nuevaApi();
  await datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'efectivo' });
  assert.equal((await datos.listarProductos(null)).length, 4);
  assert.equal((await datos.resumen(null)).count, 1);
  assert.equal((await datos.resumen({ desde: 0, hasta: null })).count, 1);
  assert.equal((await datos.resumen({ desde: null, hasta: 5000 })).count, 1);
  assert.equal((await datos.estadisticasProductos(null)).length, 4);
});

test('null o basura como datos de escritura da ErrorDatos en español', async () => {
  const { datos } = nuevaApi();
  for (const fn of ['registrarVenta', 'registrarMovimiento', 'registrarGasto', 'guardarProducto']) {
    await assert.rejects(() => datos[fn](null), e => e.name === 'ErrorDatos' && ['DATO_INVALIDO', 'NO_EXISTE'].includes(e.codigo), fn);
  }
});

test('periodo con fechas no numéricas da DATO_INVALIDO (no un S/ 0.00 silencioso)', async () => {
  const { datos } = nuevaApi();
  await assert.rejects(() => datos.resumen({ desde: '2026-12-01' }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.estadisticasProductos({ hasta: NaN }), { codigo: 'DATO_INVALIDO' });
});

test('JSON válido que no es un estado (número, lista, null) se respalda y se empieza de nuevo', async () => {
  for (const raw of ['5', '[]', 'null']) {
    const storage = almacenFalso({ caserito_v1: raw });
    const datos = crearDatos({ storage, semilla: estadoBase, ahora: () => 7 });
    assert.equal((await datos.listarProductos()).length, 4, raw);
    assert.equal(storage.getItem('caserito_v1_corrupto_7'), raw);
  }
});

test('customer se guarda también en ventas que no son fiado', async () => {
  const { datos } = nuevaApi();
  const v = await datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'yape', customer: 'Ana' });
  assert.equal(v.customer, 'Ana');
  assert.equal(v.paid, undefined);
});

test('montos absurdos se rechazan', async () => {
  const { datos } = nuevaApi();
  await assert.rejects(() => datos.guardarProducto({ id: 'p1', price: 1e308 }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.registrarGasto({ concept: 'X', amount: 1e7 }), { codigo: 'DATO_INVALIDO' });
});
