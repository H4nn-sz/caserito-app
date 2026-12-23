// Fase 1: quitar, renombrar, deshacer, ajustes, reinicio, cola asíncrona y datos ya guardados.
const test = require('node:test');
const assert = require('node:assert/strict');
const { crearDatos } = require('../../src/data/datos.js');
const { almacenFalso, estadoBase, nuevaApi } = require('./ayuda.js');

const ids = async datos => (await datos.listarProductos()).map(p => p.id);
const prod = async (datos, id) => (await datos.listarProductos({ incluirEliminados: true })).find(p => p.id === id);

test('todas las funciones devuelven una Promesa y los errores llegan como rechazo', async () => {
  const { datos } = nuevaApi();
  for (const [nombre, fn] of Object.entries(datos)) {
    const r = fn();
    assert.ok(r instanceof Promise, nombre);
    await r.catch(e => assert.equal(e.name, 'ErrorDatos', nombre));
  }
});

test('escrituras sin esperar: no se pisan, van en orden y usan los parámetros del momento', async () => {
  const { datos, leer } = nuevaApi();
  const canasta = [{ pid: 'p1', qty: 6 }];
  const a = datos.registrarVenta({ items: canasta, method: 'efectivo' });
  canasta[0].qty = 1; // cambiar después de llamar no afecta
  const b = datos.registrarVenta({ items: [{ pid: 'p1', qty: 6 }], method: 'efectivo' }); // ya no alcanza
  const c = datos.registrarGasto({ concept: 'Luz', amount: 5 });
  const d = datos.listarProductos();
  const r = await Promise.allSettled([a, b, c, d]);
  assert.deepEqual(r.map(x => x.status), ['fulfilled', 'rejected', 'fulfilled', 'fulfilled']);
  assert.equal(r[1].reason.codigo, 'SIN_STOCK');
  assert.equal(r[3].value.find(p => p.id === 'p1').stock, 4);
  assert.equal(leer().sales.length, 1);
  assert.equal(leer().expenses.length, 1);
});

test('eliminarProducto: se marca, no se borra; restaurarProducto lo devuelve a su sitio', async () => {
  const { datos, leer } = nuevaApi();
  await datos.eliminarProducto(['p3', 'p1']);
  assert.deepEqual(await ids(datos), ['p2', 'p4']);
  assert.deepEqual(leer().removedProducts.map(p => [p.id, p.deletedAt]).sort(), [['p1', 1000], ['p3', 1000]]);
  assert.equal((await datos.listarProductos({ incluirEliminados: true })).length, 4);
  await datos.eliminarProducto('p1'); // repetir no hace nada
  assert.equal(leer().removedProducts.length, 2);
  await datos.restaurarProducto(['p1', 'p3']);
  assert.deepEqual(await ids(datos), ['p1', 'p2', 'p3', 'p4']);
  assert.deepEqual(leer().products, estadoBase().products);
  assert.deepEqual(leer().removedProducts, []);
  await datos.restaurarProducto('p1'); // repetir no hace nada
  assert.deepEqual(await ids(datos), ['p1', 'p2', 'p3', 'p4']);
});

test('eliminarProducto: errores sin dejar nada a medias', async () => {
  const { datos } = nuevaApi();
  await assert.rejects(datos.eliminarProducto(['p1', 'p404']), { codigo: 'NO_EXISTE' });
  await assert.rejects(datos.eliminarProducto([]), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(datos.eliminarProducto(), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(datos.restaurarProducto('p404'), { codigo: 'NO_EXISTE' });
  assert.equal((await ids(datos)).length, 4);
});

test('producto quitado: no se vende ni se edita, pero anular una venta le devuelve el stock', async () => {
  const { datos } = nuevaApi();
  const v = await datos.registrarVenta({ items: [{ pid: 'p1', qty: 3 }], method: 'efectivo' });
  await datos.eliminarProducto('p1');
  await assert.rejects(datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'efectivo' }), { codigo: 'NO_EXISTE' });
  await assert.rejects(datos.guardarProducto({ id: 'p1', price: 3 }), { codigo: 'NO_EXISTE' });
  assert.equal((await datos.resumen()).total, 7.5); // la venta se conserva
  await datos.anularVenta(v.id);
  assert.equal((await prod(datos, 'p1')).stock, 10);
});

test('renombrarCategoria y su deshacer: solo regresan los que cambiaron', async () => {
  const { datos } = nuevaApi();
  const r = await datos.renombrarCategoria('Bebidas', ' Abarrotes ');
  assert.deepEqual(r, { anterior: 'Bebidas', nueva: 'Abarrotes', ids: ['p1'] });
  assert.equal((await datos.listarProductos({ categoria: 'Abarrotes' })).length, 2);
  await datos.renombrarCategoria(r.nueva, r.anterior, { ids: r.ids });
  assert.equal((await prod(datos, 'p1')).cat, 'Bebidas');
  assert.equal((await prod(datos, 'p2')).cat, 'Abarrotes');
  assert.deepEqual((await datos.renombrarCategoria('Bebidas', 'Bebidas')).ids, []);
  await assert.rejects(datos.renombrarCategoria('Nada', 'X'), { codigo: 'NO_EXISTE' });
  await assert.rejects(datos.renombrarCategoria('Bebidas', '  '), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(datos.renombrarCategoria('Bebidas', 'X', { ids: 'p1' }), { codigo: 'DATO_INVALIDO' });
});

test('deshacerVenta anula sin borrar; restaurarVenta la recupera', async () => {
  const { datos, leer } = nuevaApi();
  const v = await datos.registrarVenta({ items: [{ pid: 'p1', qty: 4 }], method: 'yape' });
  await datos.deshacerVenta(v.id);
  await datos.deshacerVenta(v.id);
  assert.equal(leer().sales.length, 1);
  assert.equal((await prod(datos, 'p1')).stock, 10);
  assert.deepEqual(await datos.listarVentas(), []);
  assert.equal((await datos.listarVentas({ incluirAnuladas: true })).length, 1);
  assert.equal((await datos.obtenerVenta(v.id)).voided, true);
  await datos.restaurarVenta(v.id);
  await datos.restaurarVenta(v.id);
  assert.equal((await prod(datos, 'p1')).stock, 6);
  assert.equal((await datos.listarVentas()).length, 1);
  await assert.rejects(datos.deshacerVenta('s404'), { codigo: 'NO_EXISTE' });
  await assert.rejects(datos.restaurarVenta('s404'), { codigo: 'NO_EXISTE' });
  await assert.rejects(datos.obtenerVenta('s404'), { codigo: 'NO_EXISTE' });
});

test('restaurarVenta: si ya no hay stock, no la recupera', async () => {
  const { datos } = nuevaApi();
  const v = await datos.registrarVenta({ items: [{ pid: 'p2', qty: 3 }], method: 'efectivo' });
  await datos.anularVenta(v.id);
  await datos.registrarVenta({ items: [{ pid: 'p2', qty: 1 }], method: 'efectivo' });
  await assert.rejects(datos.restaurarVenta(v.id), { codigo: 'SIN_STOCK' });
  assert.equal((await prod(datos, 'p2')).stock, 2);
  assert.equal((await datos.obtenerVenta(v.id)).voided, true);
});

test('deshacerCobro: vuelve a quedar pendiente', async () => {
  const { datos } = nuevaApi();
  const f = await datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'fiado', customer: 'Kevin' });
  await datos.cobrarFiado(f.id);
  await datos.deshacerCobro(f.id);
  await datos.deshacerCobro(f.id);
  assert.equal((await datos.fiadosPendientes()).length, 1);
  const e = await datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'efectivo' });
  await assert.rejects(datos.deshacerCobro(e.id), { codigo: 'NO_ES_FIADO' });
  await assert.rejects(datos.deshacerCobro('s404'), { codigo: 'NO_EXISTE' });
  await datos.anularVenta(f.id);
  await assert.rejects(datos.deshacerCobro(f.id), { codigo: 'ANULADA' });
});

test('anularGasto: deja de contar y queda guardado aparte', async () => {
  const { datos, leer } = nuevaApi();
  const g = await datos.registrarGasto({ concept: 'Luz', amount: 10 });
  assert.equal((await datos.listarGastos()).length, 1);
  assert.equal((await datos.listarGastos({ desde: 2000 })).length, 0);
  await datos.anularGasto(g.id);
  await datos.anularGasto(g.id);
  assert.deepEqual(await datos.listarGastos(), []);
  assert.equal((await datos.resumen()).gastos, 0);
  assert.equal(leer().voidedExpenses.length, 1);
  await assert.rejects(datos.anularGasto('g404'), { codigo: 'NO_EXISTE' });
});

test('deshacerMovimiento: entrada devuelve stock y costo; salida devuelve stock', async () => {
  const { datos, leer } = nuevaApi();
  const entra = await datos.registrarMovimiento({ pid: 'p2', type: 'in', qty: 10, cost: 4.4 });
  const sale = await datos.registrarMovimiento({ pid: 'p1', type: 'out', qty: 2 });
  assert.equal((await datos.listarMovimientos({ pid: 'p2' })).length, 1);
  await datos.deshacerMovimiento(entra.id);
  await datos.deshacerMovimiento(sale.id);
  await datos.deshacerMovimiento(entra.id);
  assert.deepEqual(leer().products, estadoBase().products);
  assert.deepEqual(await datos.listarMovimientos(), []);
  assert.equal(leer().voidedMoves.length, 2);
  await assert.rejects(datos.deshacerMovimiento('m404'), { codigo: 'NO_EXISTE' });
});

test('deshacerMovimiento: no pisa un costo nuevo ni deja stock negativo', async () => {
  const { datos } = nuevaApi();
  const a = await datos.registrarMovimiento({ pid: 'p4', type: 'in', qty: 5, cost: 1.6 });
  await datos.guardarProducto({ id: 'p4', cost: 1.7 });
  await datos.registrarVenta({ items: [{ pid: 'p4', qty: 1 }], method: 'efectivo' });
  await assert.rejects(datos.deshacerMovimiento(a.id), { codigo: 'SIN_STOCK' });
  await datos.registrarMovimiento({ pid: 'p4', type: 'in', qty: 1 });
  await datos.deshacerMovimiento(a.id);
  const p = await prod(datos, 'p4');
  assert.deepEqual([p.stock, p.cost], [0, 1.7]);
});

test('leerAjustes / guardarAjustes', async () => {
  const { datos, leer } = nuevaApi();
  assert.deepEqual(await datos.leerAjustes(), { shopName: 'Bodega de prueba', ownerName: '', mode: 'simple', hideAmounts: false, demo: false });
  const a = await datos.guardarAjustes({ shopName: ' La Esquina ', ownerName: 'Rosa', mode: 'completo', hideAmounts: true });
  assert.deepEqual(a, { shopName: 'La Esquina', ownerName: 'Rosa', mode: 'completo', hideAmounts: true, demo: false });
  await datos.guardarAjustes({ ownerName: '' });
  assert.equal(leer().ownerName, '');
  assert.equal(leer().shopName, 'La Esquina');
  for (const mal of [null, { shopName: ' ' }, { mode: 'x' }, { hideAmounts: 'si' }, { ownerName: 3 }, { version: 1 }]) {
    await assert.rejects(datos.guardarAjustes(mal), { codigo: 'DATO_INVALIDO' }, JSON.stringify(mal));
  }
  await assert.rejects(datos.guardarAjustes({ mode: 'simple', shopName: '' }), { codigo: 'DATO_INVALIDO' });
  assert.equal(leer().mode, 'completo'); // nada a medias
});

test('exportarDatos, empezarDeCero y restaurarDemo', async () => {
  const storage = almacenFalso();
  const demo = () => ({ ...estadoBase(), version: 1, demo: 3, ownerName: 'Rosa', shopName: 'Demo' });
  const datos = crearDatos({ storage, demo, semilla: estadoBase });
  await datos.eliminarProducto('p1');
  const copia = await datos.exportarDatos();
  assert.equal(copia.removedProducts.length, 1);
  await datos.empezarDeCero();
  const vacio = await datos.exportarDatos();
  for (const k of ['products', 'sales', 'moves', 'expenses', 'removedProducts', 'voidedMoves', 'voidedExpenses']) assert.deepEqual(vacio[k], [], k);
  assert.deepEqual([vacio.version, vacio.demo, vacio.shopName, vacio.mode], [2, 0, 'Bodega de prueba', 'simple']);
  await datos.restaurarCopia(copia);          // Deshacer de "borrar todo"
  assert.deepEqual(await datos.exportarDatos(), copia);
  await datos.restaurarDemo();
  assert.equal((await datos.leerAjustes()).demo, true);
  assert.equal((await datos.listarProductos()).length, 4);
  await assert.rejects(nuevaApi().datos.restaurarDemo(), { codigo: 'SIN_DEMO' });
});

test('empezarDeCero sin espacio: se queda con lo anterior', async () => {
  const { datos, storage } = nuevaApi();
  await datos.listarProductos();
  const setItem = storage.setItem;
  storage.setItem = () => { throw new Error('QuotaExceededError'); };
  await assert.rejects(datos.empezarDeCero(), { codigo: 'SIN_ESPACIO' });
  storage.setItem = setItem;
  assert.equal((await ids(datos)).length, 4);
});

// Datos tal como los deja hoy app.js (incluye decimales y campos vacíos, y un stock negativo).
const deLaApp = () => ({
  version: 1, demo: 0, shopName: 'Mi esquina', ownerName: 'Ana', mode: 'completo', hideAmounts: true,
  products: [
    { id: 'p1', sku: 'ik-500', name: 'Inca Kola', size: '', brand: '', img: 'img/vieja.webp', cat: 'Gaseosas', cost: 1.234, price: 2.5, stock: -1, min: 6 },
    { id: 'p2', sku: 'x', name: 'Con foto propia', img: 'data:image/jpeg;base64,AAAA', cat: 'Otros', cost: 1, price: 2, stock: 4, min: 1 },
  ],
  sales: [{ id: 's1', ts: 5, items: [{ pid: 'p1', qty: 3, price: 2.5, cost: 1.234 }], total: 7.5, method: 'fiado', customer: 'Lucho', paid: false, voided: false }],
  moves: [{ id: 'm1', ts: 4, pid: 'p1', type: 'in', qty: 2, note: '' }],
  expenses: [{ id: 'g1', ts: 3, concept: 'Luz', amount: 12.345 }],
});

test('datos de la app actual: leerlos no cambia cantidades, totales ni stock', async () => {
  const storage = almacenFalso({ caserito_v1: JSON.stringify(deLaApp()) });
  const datos = crearDatos({ storage, demo: () => { throw new Error('no debe usarse'); } });
  await datos.leerAjustes();
  const g = JSON.parse(storage.getItem('caserito_v1'));
  const antes = deLaApp();
  for (const k of ['products', 'sales', 'moves', 'expenses']) assert.deepEqual(g[k], antes[k], k);
  assert.equal(g.hideAmounts, true);
  // Cambiar otra cosa de un producto con un dato antiguo raro no lo bloquea ni lo redondea.
  const p = await datos.guardarProducto({ id: 'p1', price: 3 });
  assert.deepEqual([p.stock, p.cost, p.price], [-1, 1.234, 3]);
});

test('al abrir: fotos del catálogo renovadas (no las propias) y nombre en la demo', async () => {
  const estado = { ...deLaApp(), demo: 3 };
  delete estado.ownerName;
  const storage = almacenFalso({ caserito_v1: JSON.stringify(estado) });
  const datos = crearDatos({ storage, catalogo: [{ sku: 'ik-500', img: 'img/nueva.webp' }] });
  const lista = await datos.listarProductos();
  assert.deepEqual(lista.map(p => p.img), ['img/nueva.webp', 'data:image/jpeg;base64,AAAA']);
  assert.equal((await datos.leerAjustes()).ownerName, 'Rosa');
});

test('al abrir: una demo antigua se reemplaza, guardando antes una copia', async () => {
  const demo = () => ({ ...estadoBase(), demo: 3 });
  for (const viejo of [{ ...deLaApp(), demo: 2 }, { ...deLaApp(), demo: undefined, products: [{ id: 'z', name: 'Gaseosa amarilla 500 ml' }] }]) {
    const raw = JSON.stringify(viejo);
    const storage = almacenFalso({ caserito_v1: raw });
    const datos = crearDatos({ storage, demo });
    assert.equal((await datos.listarProductos()).length, 4);
    assert.equal(storage.getItem('caserito_v1_respaldo_demo'), raw);
  }
});

test('sin espacio para migrar: se puede leer, no se pisa nada y luego se respalda', async () => {
  const raw = JSON.stringify(deLaApp());
  const storage = almacenFalso({ caserito_v1: raw });
  const setItem = storage.setItem;
  storage.setItem = () => { throw new Error('QuotaExceededError'); };
  const datos = crearDatos({ storage });
  assert.equal((await datos.listarProductos()).length, 2);
  await assert.rejects(datos.registrarGasto({ concept: 'X', amount: 1 }), { codigo: 'SIN_ESPACIO' });
  assert.equal(storage.getItem('caserito_v1'), raw);
  storage.setItem = setItem;
  await datos.registrarGasto({ concept: 'X', amount: 1 });
  assert.equal(storage.getItem('caserito_v1_respaldo_v1'), raw);
});

// Almacén con un tope de caracteres, como el del navegador
function almacenConTope(tope, inicial) {
  const m = new Map(Object.entries(inicial));
  const usado = () => [...m].reduce((a, [k, v]) => a + k.length + v.length, 0);
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => {
      const antes = m.has(k) ? k.length + m.get(k).length : 0;
      if (usado() - antes + k.length + String(v).length > tope) throw new Error('QuotaExceededError');
      m.set(k, String(v));
    },
    removeItem: k => m.delete(k),
    get length() { return m.size; },
    key: i => [...m.keys()][i] ?? null,
  };
}

test('con el almacén casi lleno, actualizar no impide seguir vendiendo', async () => {
  const viejo = estadoBase();
  viejo.version = 1;
  viejo.products[0].img = 'data:image/jpeg;base64,' + 'A'.repeat(60000);
  const raw = JSON.stringify(viejo);
  const storage = almacenConTope(raw.length + 4000, { caserito_v1: raw });
  const datos = crearDatos({ storage });
  for (let i = 0; i < 3; i++) await datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'efectivo' });
  const g = JSON.parse(storage.getItem('caserito_v1'));
  assert.equal(g.sales.length, 3);
  assert.equal(g.products[0].stock, 7);
  assert.equal(g.products[0].img, viejo.products[0].img);
});

test('empezar de cero borra también las copias con nombres de clientes', async () => {
  const { datos, storage } = nuevaApi();
  storage.setItem('caserito_v1_respaldo_v1', '{"sales":[{"customer":"Juan"}]}');
  storage.setItem('caserito_v1_respaldo_demo', '{}');
  await datos.empezarDeCero();
  assert.equal(storage.getItem('caserito_v1_respaldo_v1'), null);
  assert.equal(storage.getItem('caserito_v1_respaldo_demo'), null);
});
