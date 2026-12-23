// Guardado en SQLite (app de Android). El plugin se imita con el SQLite de Node: ver plugin-sqlite.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { crearDatos, copiaAnterior, soltarSQLite, CLAVE, MARCA_SQLITE } = require('../../src/data/datos.js');
const { crearAlmacen, huella } = require('../../src/data/sqlite.js');
const { almacenFalso, estadoBase } = require('./ayuda.js');
const { pluginFalso } = require('./plugin-sqlite.js');

const FOTO = 'data:image/jpeg;base64,AAAA';
function bodega() {
  const e = estadoBase();
  e.ownerName = "D'Ángela 🥖";
  e.products[0].img = FOTO;
  e.products[1].raro = { a: [1, null] };                    // un campo que la app no conoce no se pierde
  e.sales.push({ id: 's1', ts: 500, items: [{ pid: 'p1', qty: 2, price: 2.5, cost: 1.8 }, { pid: 'p2', qty: 1, price: 5, cost: 4.2 }], total: 10, method: 'fiado', customer: 'Sra. "Lucha"', paid: false, voided: false });
  e.moves.push({ id: 'm1', ts: 400, pid: 'p1', type: 'in', qty: 3, note: '' });
  e.expenses.push({ id: 'g1', ts: 300, concept: 'Luz', amount: 135.1 });
  return e;
}
// "Abrir la app": una instancia nueva sobre el mismo celular (mismo localStorage y misma base).
function abrir({ storage = almacenFalso({ [CLAVE]: JSON.stringify(bodega()) }), plugin = pluginFalso(), tiempo = { ahora: 1000 }, demo } = {}) {
  const datos = crearDatos({ storage, sqlite: crearAlmacen(plugin), demo, semilla: demo || estadoBase, ahora: () => tiempo.ahora });
  return { datos, storage, plugin, tiempo };
}
const silencio = t => t.mock.method(console, 'warn', () => {});
const uno = (plugin, sql, ...v) => plugin.db.prepare(sql).get(...v);
const stockPorHistoria = plugin => Object.fromEntries(plugin.db.prepare('SELECT producto_id id, SUM(cambio) n FROM stock_cambios GROUP BY 1').all().map(f => [f.id, f.n]));

test('la primera vez pasa todo a SQLite sin perder nada y conserva lo anterior como copia', async () => {
  const { datos, storage, plugin } = abrir();
  assert.equal(huella(await datos.exportarDatos()), huella(Object.assign(bodega(), { removedProducts: [], voidedMoves: [], voidedExpenses: [] })));
  assert.ok(storage.getItem(CLAVE));
  assert.ok(storage.getItem(MARCA_SQLITE));
  // dinero en céntimos enteros y foto fuera de la ficha
  assert.deepEqual({ ...uno(plugin, "SELECT costo_c, precio_c, imagen FROM productos WHERE id = 'p1'") }, { costo_c: 180, precio_c: 250, imagen: null });
  assert.equal(uno(plugin, "SELECT monto_c m FROM gastos").m, 13510);
  assert.equal(uno(plugin, "SELECT typeof(monto_c) t FROM gastos").t, 'integer');
  // y al volver a abrir, sale de SQLite aunque la copia vieja diga otra cosa
  storage.setItem(CLAVE, JSON.stringify(estadoBase()));
  const otra = abrir({ storage, plugin });
  assert.equal((await otra.datos.listarVentas()).length, 1);
  assert.equal((await otra.datos.listarProductos())[0].img, FOTO);
});

test('una venta escribe solo lo suyo, y lo guardado sigue al volver a abrir', async () => {
  const { datos, storage, plugin, tiempo } = abrir();
  await datos.leerAjustes();
  plugin.escrituras.length = 0;
  tiempo.ahora = 2000;
  const v = await datos.registrarVenta({ items: [{ pid: 'p1', qty: 2 }], method: 'yape' });
  assert.deepEqual(plugin.escrituras, [4]);                 // producto, historia de stock, venta y su línea
  assert.match(v.id, /^s[0-9a-f-]{36}$/);
  await datos.leerAjustes();
  assert.equal(plugin.escrituras.length, 1, 'leer no escribe');
  const otra = abrir({ storage, plugin }).datos;
  assert.deepEqual(await otra.obtenerVenta(v.id), v);
  assert.equal((await otra.listarProductos())[0].stock, 8);
  assert.deepEqual({ ...uno(plugin, "SELECT cambio, origen, ts FROM stock_cambios ORDER BY rowid DESC LIMIT 1") }, { cambio: -2, origen: 'registrarVenta', ts: 2000 });
});

test('si la escritura falla, avisa y no queda nada a medias', async t => {
  silencio(t);
  const { datos, plugin, storage } = abrir();
  await datos.leerAjustes();
  plugin.fallar = () => new Error('database or disk is full');
  await assert.rejects(datos.registrarVenta({ items: [{ pid: 'p1', qty: 2 }], method: 'yape' }), { codigo: 'SIN_ESPACIO' });
  await assert.rejects(datos.empezarDeCero(), { codigo: 'SIN_ESPACIO' });
  plugin.fallar = () => new Error('otra cosa');
  await assert.rejects(datos.registrarGasto({ concept: 'Agua', amount: 5 }), { codigo: 'SIN_GUARDAR' });
  plugin.fallar = null;
  assert.equal((await datos.listarVentas()).length, 1);
  assert.equal((await datos.listarProductos())[0].stock, 10);
  assert.equal((await datos.listarGastos()).length, 1);
  assert.ok(storage.getItem(CLAVE), 'la copia no se borra si no se pudo empezar de cero');
  await datos.registrarVenta({ items: [{ pid: 'p1', qty: 2 }], method: 'yape' });
  assert.equal((await datos.listarProductos())[0].stock, 8);
});

test('si la migración falla se sigue con localStorage, y la próxima vez pasa lo último', async t => {
  silencio(t);
  const plugin = pluginFalso();
  plugin.fallar = () => new Error('algo salió mal');
  const { datos, storage } = abrir({ plugin });
  await datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'yape' });
  assert.equal(JSON.parse(storage.getItem(CLAVE)).sales.length, 2);
  assert.equal(storage.getItem(MARCA_SQLITE), null);
  plugin.fallar = null;
  const otra = abrir({ storage, plugin }).datos;
  assert.equal((await otra.listarVentas()).length, 2);
  assert.ok(storage.getItem(MARCA_SQLITE));
});

test('si lo copiado no coincide con lo original, no se da por bueno', async t => {
  silencio(t);
  const plugin = pluginFalso();
  const consulta = plugin.query;
  let alterar = true;
  plugin.query = async p => {
    const r = await consulta(p);
    if (alterar && /FROM ventas/.test(p.statement) && r.values.length) r.values[0].total_c += 1;
    return r;
  };
  const { datos, storage } = abrir({ plugin });
  assert.equal((await datos.listarVentas())[0].total, 10);
  await datos.registrarGasto({ concept: 'Agua', amount: 5 });
  assert.equal(JSON.parse(storage.getItem(CLAVE)).expenses.length, 2);   // sigue en localStorage
  alterar = false;
  assert.equal((await abrir({ storage, plugin }).datos.listarGastos()).length, 2);
});

test('si SQLite no abre después de haber migrado, lo dice y no muestra datos viejos', async t => {
  silencio(t);
  const { datos, storage } = abrir();
  await datos.leerAjustes();
  const roto = pluginFalso();
  roto.open = async () => { throw new Error('Open: file is not a database'); };
  await assert.rejects(abrir({ storage, plugin: roto }).datos.listarVentas(), { codigo: 'SIN_ABRIR' });
});

test('si la base llega vacía después de haber migrado, no muestra datos viejos: el vendedor decide', async () => {
  const { datos, storage, tiempo } = abrir();
  await datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'efectivo' });
  await assert.rejects(abrir({ storage }).datos.listarVentas(), { codigo: 'SIN_DATOS' });
  assert.deepEqual(copiaAnterior(storage), { ts: tiempo.ahora });
  soltarSQLite(storage);
  assert.equal((await abrir({ storage }).datos.listarVentas()).length, 1);   // la copia: sin la venta de después
  storage.removeItem(CLAVE);
  await assert.rejects(abrir({ storage }).datos.listarVentas(), { codigo: 'SIN_DATOS' });   // sin copia, tampoco sale la demo
  assert.equal(copiaAnterior(storage), null);
});

test('si se borra localStorage pero la base sigue, no es un celular nuevo', async () => {
  const { datos, plugin } = abrir();
  await datos.leerAjustes();
  assert.equal(await datos.esNuevo(), false);
  const otra = abrir({ storage: almacenFalso(), plugin });
  assert.equal((await otra.datos.listarVentas()).length, 1);
  assert.equal(await otra.datos.esNuevo(), false);
  const nuevo = abrir({ storage: almacenFalso() });
  await nuevo.datos.leerAjustes();
  assert.equal(await nuevo.datos.esNuevo(), true);
});

test('la migración terminó pero el aviso falló: las ventas de esa sesión no se pierden', async t => {
  silencio(t);
  const plugin = pluginFalso(), original = plugin.executeSet;
  plugin.executeSet = async d => { const r = await original(d); if (d.set[0].values[0] === '_lista') throw new Error('aviso perdido'); return r; };
  const { datos, storage } = abrir({ plugin });
  await datos.registrarVenta({ items: [{ pid: 'p1', qty: 1 }], method: 'efectivo' });
  assert.equal((await abrir({ storage, plugin }).datos.listarVentas()).length, 2);
});

test('empezar de cero no deja nombres de clientes en el archivo', async () => {
  const fs = require('node:fs'), archivo = require('node:path').join(fs.mkdtempSync(require('node:os').tmpdir() + '/caserito-'), 'b.db');
  const { datos } = abrir({ plugin: pluginFalso(archivo) });
  await datos.registrarMovimiento({ pid: 'p2', type: 'in', qty: 5 });
  for (let i = 0; i < 5; i++) await datos.registrarVenta({ items: [{ pid: 'p2', qty: 1 }], method: 'fiado', customer: 'Zenobia Quispe' });
  assert.ok(fs.readFileSync(archivo).includes('Zenobia'));
  await datos.empezarDeCero();
  assert.ok(!fs.readFileSync(archivo).includes('Zenobia'));
  fs.rmSync(require('node:path').dirname(archivo), { recursive: true });
});

test('empezar de cero borra también las copias, y Deshacer lo recupera', async () => {
  const { datos, storage, plugin } = abrir();
  const antes = await datos.exportarDatos();
  await datos.empezarDeCero();
  assert.equal(storage.getItem(CLAVE), null);
  assert.equal(await abrir({ storage, plugin }).datos.esNuevo(), false, 'no vuelve a salir la bienvenida');
  for (const t of ['ventas', 'venta_items', 'productos', 'fotos', 'gastos', 'movimientos', 'stock_cambios']) assert.equal(uno(plugin, `SELECT COUNT(*) n FROM ${t}`).n, 0, t);
  assert.equal((await abrir({ storage, plugin }).datos.leerAjustes()).shopName, 'Bodega de prueba');
  await datos.restaurarCopia(antes);
  assert.equal(huella(await abrir({ storage, plugin }).datos.exportarDatos()), huella(antes));
});

test('el celular lleno no impide pasar a SQLite', async () => {
  const storage = almacenFalso({ [CLAVE]: JSON.stringify(bodega()) });
  const poner = storage.setItem;
  storage.setItem = (k, v) => { if (storage.getItem(CLAVE)) throw new Error('QuotaExceededError'); poner(k, v); };
  const { datos, plugin } = abrir({ storage });
  assert.equal((await datos.listarVentas()).length, 1);
  assert.ok(storage.getItem(MARCA_SQLITE));
  assert.equal((await abrir({ storage, plugin }).datos.listarVentas()).length, 1);
});

test('muchas ventas: se leen por páginas y en orden', async () => {
  const e = estadoBase();
  for (let i = 0; i < 9001; i++) e.sales.push({ id: 's' + i, ts: i, items: [{ pid: 'p1', qty: 1, price: 2.5, cost: 1.8 }], total: 2.5, method: 'yape', voided: false });
  const { datos, storage, plugin } = abrir({ storage: almacenFalso({ [CLAVE]: JSON.stringify(e) }) });
  await datos.leerAjustes();
  const ventas = await abrir({ storage, plugin }).datos.listarVentas();
  assert.equal(ventas.length, 9001);
  assert.ok(ventas.every((v, i) => v.ts === i && v.items.length === 1));
});

// La prueba más exigente: cientos de operaciones al azar deben dejar lo mismo en localStorage y en SQLite.
test('localStorage y SQLite dan siempre el mismo resultado', async t => {
  let semilla = 7;
  const azar = n => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return Math.floor(semilla / 2147483648 * n); };
  let cuenta = 0;
  t.mock.method(globalThis.crypto, 'randomUUID', () => 'id' + cuenta++);
  const tiempo = { ahora: 1000 };
  const base = JSON.stringify(bodega());
  const local = crearDatos({ storage: almacenFalso({ [CLAVE]: base }), semilla: estadoBase, ahora: () => tiempo.ahora });
  const cel = abrir({ storage: almacenFalso({ [CLAVE]: base }), tiempo });
  let sql = cel.datos, hechas = 0;
  const elegir = l => (l.length ? l[azar(l.length)].id : 'nada');
  for (let i = 0; i < 600; i++) {
    tiempo.ahora += 10;
    const e = await local.exportarDatos();
    const pid = elegir([...e.products, ...e.removedProducts]);
    const operaciones = [
      ['registrarVenta', { items: [{ pid, qty: 1 + azar(3) }, { pid: elegir(e.products), qty: 1 }], method: ['yape', 'fiado', 'efectivo'][azar(3)], customer: 'Ana' }],
      ['anularVenta', elegir(e.sales)], ['restaurarVenta', elegir(e.sales)], ['cobrarFiado', elegir(e.sales)], ['deshacerCobro', elegir(e.sales)],
      ['registrarMovimiento', { pid, type: azar(3) ? 'in' : 'out', qty: 1 + azar(20), note: 'x', cost: azar(2) ? azar(900) / 100 : undefined }],
      ['deshacerMovimiento', elegir(e.moves)], ['registrarGasto', { concept: 'Luz', amount: 1 + azar(5000) / 100 }], ['anularGasto', elegir(e.expenses)],
      ['guardarProducto', { name: 'Nuevo ' + i, cost: azar(500) / 100, price: azar(900) / 100, stock: azar(30), min: 2, img: azar(2) ? FOTO + i : '' }],
      ['guardarProducto', { id: pid, price: azar(900) / 100, img: ['', FOTO + i, 'img/productos/x.webp'][azar(3)] }],
      ['eliminarProducto', pid], ['restaurarProducto', pid], ['renombrarCategoria', 'Otros', 'Varios'], ['renombrarCategoria', 'Varios', 'Otros'],
      ['guardarAjustes', { hideAmounts: !!azar(2), ownerName: 'N' + i }],
    ];
    const [nombre, ...args] = operaciones[azar(operaciones.length)];
    const antes = cuenta;
    const r1 = await local[nombre](...args).then(v => ({ v }), x => ({ codigo: x.codigo }));
    cuenta = antes;
    const r2 = await sql[nombre](...args).then(v => ({ v }), x => ({ codigo: x.codigo }));
    assert.deepEqual(r2, r1, nombre);
    if (!r1.codigo) hechas++;
    if (i % 5 === 0) sql = abrir({ storage: cel.storage, plugin: cel.plugin, tiempo }).datos;      // cerrar y abrir la app
    const final = await sql.exportarDatos();
    assert.equal(huella(final), huella(await local.exportarDatos()), `${nombre} (${i})`);
    const historia = stockPorHistoria(cel.plugin);
    for (const p of [...final.products, ...final.removedProducts]) assert.equal(historia[p.id] || 0, p.stock, `historia del stock de ${p.id}`);
  }
  assert.ok(hechas > 300, 'la mayoría de operaciones sí se hizo: ' + hechas);
});
