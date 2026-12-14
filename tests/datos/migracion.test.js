const test = require('node:test');
const assert = require('node:assert/strict');
const { crearDatos, migrar, VERSION } = require('../../src/data/datos.js');
const { almacenFalso, estadoBase } = require('./ayuda.js');

const v1 = () => {
  const e = estadoBase();
  e.version = 1;
  e.sales = [{ id: 's1', ts: 1, items: [{ pid: 'p1', qty: 1, price: 2.5, cost: 1.8 }], total: 2.5, method: 'efectivo' }];
  return e;
};

test('migrar: v1 → v2 agrega voided=false a cada venta y sube version', async () => {
  const r = migrar(v1());
  assert.equal(VERSION, 2);
  assert.equal(r.version, 2);
  assert.equal(r.sales[0].voided, false);
});

test('migrar: no modifica el objeto original', async () => {
  const original = v1();
  migrar(original);
  assert.equal(original.version, 1);
  assert.equal(original.sales[0].voided, undefined);
});

test('migrar: sin version se trata como v1; respeta voided existente', async () => {
  const e = v1();
  delete e.version;
  e.sales[0].voided = true;
  const r = migrar(e);
  assert.equal(r.version, 2);
  assert.equal(r.sales[0].voided, true);
});

test('migrar: rechaza datos de una versión futura', async () => {
  const e = estadoBase();
  e.version = 99;
  assert.throws(() => migrar(e), { codigo: 'VERSION_FUTURA' });
});

test('carga: datos v1 en localStorage se migran y se guarda respaldo', async () => {
  const raw = JSON.stringify(v1());
  const storage = almacenFalso({ caserito_v1: raw });
  const datos = crearDatos({ storage, semilla: () => { throw new Error('no debe usarse'); } });
  assert.equal((await datos.fiadosPendientes()).length, 0); // fuerza la carga
  assert.equal(storage.getItem('caserito_v1_respaldo_v1'), raw);
  const guardado = JSON.parse(storage.getItem('caserito_v1'));
  assert.equal(guardado.version, 2);
  assert.equal(guardado.sales[0].voided, false);
});

test('carga: sin datos usa la semilla (demo v1) y la migra', async () => {
  const storage = almacenFalso();
  const datos = crearDatos({ storage, semilla: v1 });
  assert.equal((await datos.listarProductos()).length, 4);
  assert.equal(JSON.parse(storage.getItem('caserito_v1')).version, 2);
});

test('carga: JSON dañado se respalda aparte, no se pierde', async () => {
  const storage = almacenFalso({ caserito_v1: '{roto' });
  const datos = crearDatos({ storage, semilla: estadoBase, ahora: () => 42 });
  assert.equal((await datos.listarProductos()).length, 4);
  assert.equal(storage.getItem('caserito_v1_corrupto_42'), '{roto');
});

test('carga: funciona con la demo real de data.js', async () => {
  // data.js es un script de navegador: se ejecuta con un `window` falso.
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');
  const ctx = { window: {} };
  for (const f of ['catalogo.js', 'data.js']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'), ctx);
  const storage = almacenFalso();
  const datos = crearDatos({ storage, semilla: ctx.window.CASERITO_DEMO });
  const r = await datos.resumen();
  assert.ok(r.count > 1000);
  assert.ok(r.profit > 0);
  const guardado = JSON.parse(storage.getItem('caserito_v1'));
  assert.equal(guardado.version, 2);
  assert.equal(guardado.demo, 3); // la marca de la demo se conserva
  assert.ok(guardado.sales.every(s => s.voided === false));
  // Las gaseosas del catálogo pasan con sus campos y se pueden volver a guardar tal cual.
  const gaseosas = await datos.listarProductos({ categoria: 'Gaseosas' });
  assert.ok(gaseosas.length > 0);
  assert.ok(gaseosas.every(p => p.sku && p.img && p.brand && p.size));
  // (un opcional vacío, como barcode: '' en las latas, se quita al guardar)
  const sinVacios = p => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== ''));
  for (const p of await datos.listarProductos()) assert.deepEqual(await datos.guardarProducto(p), sinVacios(p));
});
