/* Caserito — guardado en SQLite (solo en la app de Android).
   Lo usa src/data/datos.js; nadie más lo llama. Tablas y reglas: docs/modelo-datos.md.
   El plugin es @capacitor-community/sqlite. Se le habla directo por Capacitor.Plugins: la web no tiene paso de build.

   Trabaja con el mismo estado que la capa de datos: `leer()` lo arma desde las tablas y `guardar(estado)` compara
   con lo último guardado y escribe solo lo que cambió, todo en una sola transacción. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CaseritoSQLite = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BASE = 'caserito';
  const PAGINA = 4000;            // filas por lectura, para no pasar textos enormes entre Android y la pantalla
  const MAX_VALORES = 900;        // SQLite acepta 999 "?" por sentencia en los celulares más viejos

  // [campo en la app, columna, tipo]. Dinero en céntimos enteros.
  const CAMPOS = {
    productos: [['name', 'nombre', 'texto'], ['cat', 'categoria', 'texto'], ['cost', 'costo_c', 'dinero'], ['price', 'precio_c', 'dinero'],
      ['stock', 'stock', 'entero'], ['min', 'minimo', 'entero'], ['sku', 'sku', 'texto'], ['brand', 'marca', 'texto'], ['size', 'tamano', 'texto'],
      ['img', 'imagen', 'texto'], ['barcode', 'barras', 'texto'], ['deletedAt', 'eliminado_en', 'entero'], ['deletedIndex', 'eliminado_pos', 'entero']],
    ventas: [['ts', 'ts', 'entero'], ['total', 'total_c', 'dinero'], ['method', 'metodo', 'texto'], ['customer', 'cliente', 'texto'],
      ['paid', 'pagada', 'logico'], ['voided', 'anulada', 'logico']],
    venta_items: [['pid', 'producto_id', 'texto'], ['qty', 'cantidad', 'entero'], ['price', 'precio_c', 'dinero'], ['cost', 'costo_c', 'dinero']],
    movimientos: [['ts', 'ts', 'entero'], ['pid', 'producto_id', 'texto'], ['type', 'tipo', 'texto'], ['qty', 'cantidad', 'entero'], ['note', 'nota', 'texto'],
      ['cost', 'costo_c', 'dinero'], ['prevCost', 'costo_previo_c', 'dinero'], ['voidedAt', 'anulado_en', 'entero']],
    gastos: [['ts', 'ts', 'entero'], ['concept', 'concepto', 'texto'], ['amount', 'monto_c', 'dinero'], ['voidedAt', 'anulado_en', 'entero']],
  };
  const columnas = t => CAMPOS[t].map(([, col, tipo]) => `${col} ${tipo === 'texto' ? 'TEXT' : 'INTEGER'}`).join(', ');
  const TABLAS = ['ajustes', 'productos', 'fotos', 'ventas', 'venta_items', 'movimientos', 'gastos', 'stock_cambios'];
  // `extra` guarda en JSON lo que no tiene columna o vino con un formato raro: nada se pierde ni se "arregla" en silencio.
  const ESQUEMA = [
    'CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY NOT NULL, valor TEXT NOT NULL);',
    `CREATE TABLE IF NOT EXISTS productos (id TEXT PRIMARY KEY NOT NULL, orden INTEGER NOT NULL, ${columnas('productos')}, extra TEXT);`,
    'CREATE TABLE IF NOT EXISTS fotos (producto_id TEXT PRIMARY KEY NOT NULL, datos TEXT NOT NULL);',
    `CREATE TABLE IF NOT EXISTS ventas (id TEXT PRIMARY KEY NOT NULL, ${columnas('ventas')}, extra TEXT);`,
    `CREATE TABLE IF NOT EXISTS venta_items (venta_id TEXT NOT NULL, linea INTEGER NOT NULL, ${columnas('venta_items')}, extra TEXT, PRIMARY KEY (venta_id, linea));`,
    `CREATE TABLE IF NOT EXISTS movimientos (id TEXT PRIMARY KEY NOT NULL, ${columnas('movimientos')}, extra TEXT);`,
    `CREATE TABLE IF NOT EXISTS gastos (id TEXT PRIMARY KEY NOT NULL, ${columnas('gastos')}, extra TEXT);`,
    // Historia del stock: la suma de `cambio` de un producto es siempre su stock (servirá para sincronizar).
    'CREATE TABLE IF NOT EXISTS stock_cambios (producto_id TEXT NOT NULL, ts INTEGER NOT NULL, cambio INTEGER NOT NULL, origen TEXT NOT NULL);',
    'CREATE INDEX IF NOT EXISTS ix_ventas_ts ON ventas (ts);',
  ].join('\n');

  // ---------- De la app a la tabla y al revés ----------
  const aCelda = {
    texto: v => (typeof v === 'string' ? v : undefined),
    entero: v => (Number.isSafeInteger(v) ? v : undefined),
    dinero: v => (typeof v === 'number' && Number.isSafeInteger(Math.round(v * 100)) ? Math.round(v * 100) : undefined),
    logico: v => (typeof v === 'boolean' ? Number(v) : undefined),
  };
  const deCelda = { texto: v => v, entero: v => v, dinero: v => v / 100, logico: v => v === 1 };

  // Devuelve los valores en el orden de las columnas, con `extra` al final.
  function aFila(tabla, obj, aparte) {
    const extra = {};
    const conColumna = new Set(aparte);
    const fila = CAMPOS[tabla].map(([campo, , tipo]) => {
      conColumna.add(campo);
      if (obj[campo] === undefined) return null;
      const v = aCelda[tipo](obj[campo]);
      if (v !== undefined) return v;
      extra[campo] = obj[campo];
      return null;
    });
    for (const k of Object.keys(obj)) if (!conColumna.has(k) && obj[k] !== undefined) extra[k] = obj[k];
    fila.push(Object.keys(extra).length ? JSON.stringify(extra) : null);
    return fila;
  }
  function deFila(tabla, fila, base) {
    const obj = base || {};
    for (const [campo, col, tipo] of CAMPOS[tabla]) if (fila[col] !== null && fila[col] !== undefined) obj[campo] = deCelda[tipo](fila[col]);
    return fila.extra ? Object.assign(obj, JSON.parse(fila.extra)) : obj;
  }

  const LISTAS = ['products', 'removedProducts', 'sales', 'moves', 'voidedMoves', 'expenses', 'voidedExpenses'];
  const esFoto = img => typeof img === 'string' && img.startsWith('data:');

  // Texto que identifica el contenido del estado sin importar el orden de los campos; el dinero, en céntimos.
  function huella(estado) {
    const ordenar = v => (Array.isArray(v) ? v.map(ordenar)
      : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => [k, ordenar(v[k])]))
        : v);
    const porId = l => [...l].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const redondear = (tabla, o) => {
      const r = Object.assign({}, o);
      for (const [campo, , tipo] of CAMPOS[tabla]) if (tipo === 'dinero' && aCelda.dinero(r[campo]) !== undefined) r[campo] = aCelda.dinero(r[campo]) / 100;
      return r;
    };
    const e = Object.assign({}, estado);
    for (const k of LISTAS) e[k] = e[k] || [];
    e.products = e.products.map(p => redondear('productos', p));
    e.removedProducts = e.removedProducts.map(p => redondear('productos', p));
    e.sales = e.sales.map(s => Object.assign(redondear('ventas', s), { items: s.items.map(i => redondear('venta_items', i)) }));
    e.moves = e.moves.map(m => redondear('movimientos', m));
    e.voidedMoves = porId(e.voidedMoves.map(m => redondear('movimientos', m)));
    e.expenses = e.expenses.map(g => redondear('gastos', g));
    e.voidedExpenses = porId(e.voidedExpenses.map(g => redondear('gastos', g)));
    return JSON.stringify(ordenar(e));
  }

  // ---------- Almacén ----------
  /** @param {object} plugin  Capacitor.Plugins.CapacitorSQLite (o una imitación en las pruebas) */
  function crearAlmacen(plugin) {
    let guardado = null;      // resumen de lo que ya está en las tablas, para escribir solo los cambios
    let lista = false;        // true = SQLite ya es la fuente de los datos (la migración terminó y se comprobó)
    const LISTA = { statement: 'INSERT INTO ajustes (clave, valor) VALUES (?, ?)', values: ['_lista', '1'] };

    const consultar = async (statement, values = []) => (await plugin.query({ database: BASE, statement, values, readonly: false })).values || [];
    const lote = set => plugin.executeSet({ database: BASE, set, transaction: true, readonly: false, returnMode: 'no' });

    async function abrir() {
      try {
        await plugin.createConnection({ database: BASE, version: 1, encrypted: false, mode: 'no-encryption', readonly: false });
      } catch (e) {
        // La pantalla se recargó y Android todavía tiene la conexión: se sigue usando.
        if (!/already exists/i.test(String(e && e.message))) throw e;
      }
      await plugin.open({ database: BASE, readonly: false });
      // Lo borrado se sobrescribe: "Empezar desde cero" no deja nombres de clientes en el archivo. Si no se puede, se sigue.
      try { await consultar('PRAGMA secure_delete = ON'); } catch (e) { console.warn('secure_delete:', e && e.message); }
      await plugin.execute({ database: BASE, statements: ESQUEMA, transaction: true, readonly: false });
    }

    async function todas(tabla) {
      const filas = [];
      for (let ultimo = 0; ;) {
        const pagina = await consultar(`SELECT rowid AS n, * FROM ${tabla} WHERE rowid > ? ORDER BY rowid LIMIT ${PAGINA}`, [ultimo]);
        for (const f of pagina) filas.push(f);
        if (pagina.length < PAGINA) return filas;
        ultimo = pagina[pagina.length - 1].n;
      }
    }

    // Arma el estado completo. Devuelve null si nunca se terminó de pasar los datos a SQLite.
    async function leer({ sinTerminar = false } = {}) {
      const ajustes = await consultar('SELECT clave, valor FROM ajustes');
      lista = ajustes.some(a => a.clave === '_lista');
      if (!lista && !sinTerminar) return null;
      const estado = {};
      for (const a of ajustes) if (a.clave !== '_lista') estado[a.clave] = JSON.parse(a.valor);
      for (const k of LISTAS) estado[k] = [];

      const fotos = new Map((await todas('fotos')).map(f => [f.producto_id, f.datos]));
      for (const f of (await todas('productos')).sort((a, b) => a.orden - b.orden)) {
        const p = deFila('productos', f, { id: f.id });
        if (fotos.has(p.id)) p.img = fotos.get(p.id);
        (f.eliminado_en === null ? estado.products : estado.removedProducts).push(p);
      }
      const ventas = new Map();
      for (const f of await todas('ventas')) {
        const s = deFila('ventas', f, { id: f.id, items: [] });
        ventas.set(s.id, s);
        estado.sales.push(s);
      }
      for (const f of await todas('venta_items')) ventas.get(f.venta_id).items.push(deFila('venta_items', f));
      for (const f of await todas('movimientos')) (f.anulado_en === null ? estado.moves : estado.voidedMoves).push(deFila('movimientos', f, { id: f.id }));
      for (const f of await todas('gastos')) (f.anulado_en === null ? estado.expenses : estado.voidedExpenses).push(deFila('gastos', f, { id: f.id }));
      guardado = resumir(estado);
      return estado;
    }

    // Lo que puede cambiar de cada registro. Una venta solo cambia al anularla o cobrarla, y un movimiento o gasto
    // solo al deshacerlo; si algún día se edita otro campo, hay que sumarlo aquí (las pruebas lo detectan).
    const marcaVenta = s => `${s.voided}|${s.paid}`;
    const marcaAnulable = x => String(x.voidedAt);
    function resumir(estado) {
      const r = { ajustes: new Map(), productos: new Map(), ventas: new Map(), movimientos: new Map(), gastos: new Map() };
      for (const k of Object.keys(estado)) if (!LISTAS.includes(k) && estado[k] !== undefined) r.ajustes.set(k, JSON.stringify(estado[k]));
      const productos = lista => lista.forEach((p, orden) => {
        const foto = esFoto(p.img) ? p.img : null;
        const fila = aFila('productos', foto ? Object.assign({}, p, { img: undefined }) : p, ['id']);
        r.productos.set(p.id, { fila: [p.id, orden, ...fila], marca: JSON.stringify([orden, fila]), foto, stock: Number.isSafeInteger(p.stock) ? p.stock : 0 });
      });
      productos(estado.products); productos(estado.removedProducts);
      for (const s of estado.sales) r.ventas.set(s.id, marcaVenta(s));
      for (const m of [...estado.moves, ...estado.voidedMoves]) r.movimientos.set(m.id, marcaAnulable(m));
      for (const g of [...estado.expenses, ...estado.voidedExpenses]) r.gastos.set(g.id, marcaAnulable(g));
      return r;
    }

    // Junta muchas filas por sentencia. `cambian` = columnas que se actualizan si el id ya existe.
    function insertar(set, tabla, cols, filas, llave, cambian) {
      const porVez = Math.floor(MAX_VALORES / cols.length);
      const final = llave ? ` ON CONFLICT (${llave}) DO UPDATE SET ${cambian.map(c => `${c} = excluded.${c}`).join(', ')}` : '';
      for (let i = 0; i < filas.length; i += porVez) {
        const grupo = filas.slice(i, i + porVez);
        const huecos = `(${cols.map(() => '?').join(',')})`;
        set.push({ statement: `INSERT INTO ${tabla} (${cols.join(',')}) VALUES ${grupo.map(() => huecos).join(',')}${final}`, values: grupo.flat() });
      }
    }
    const cols = t => [...CAMPOS[t].map(c => c[1]), 'extra'];

    /**
     * Guarda el estado. Con `todo` reemplaza lo que hubiera (migración, empezar de cero, restaurar).
     * Si falla no queda nada a medias: es una sola transacción.
     */
    async function guardar(estado, { todo = false, origen = 'cambio', ts = Date.now() } = {}) {
      const nuevo = resumir(estado);
      const total = l => l.reduce((n, k) => n + estado[k].length, 0);
      if (nuevo.productos.size !== total(['products', 'removedProducts']) || nuevo.ventas.size !== estado.sales.length ||
        nuevo.movimientos.size !== total(['moves', 'voidedMoves']) || nuevo.gastos.size !== total(['expenses', 'voidedExpenses'])) {
        throw new Error('Hay registros con el mismo id.');
      }
      const antes = todo || !guardado ? null : guardado;
      if (!todo && !antes) throw new Error('Falta leer los datos antes de guardar cambios.');
      const set = [];
      const cambio = (tabla, id) => !antes || antes[tabla].get(id) !== nuevo[tabla].get(id);

      if (!antes) for (const t of TABLAS) set.push({ statement: `DELETE FROM ${t}`, values: [] });
      else for (const k of antes.ajustes.keys()) if (!nuevo.ajustes.has(k)) set.push({ statement: 'DELETE FROM ajustes WHERE clave = ?', values: [k] });
      insertar(set, 'ajustes', ['clave', 'valor'], [...nuevo.ajustes].filter(([k]) => cambio('ajustes', k)), 'clave', ['valor']);

      const productos = [], fotos = [], stock = [];
      for (const [id, p] of nuevo.productos) {
        const a = antes && antes.productos.get(id);
        if (!a || a.marca !== p.marca) productos.push(p.fila);
        if (p.foto && (!a || a.foto !== p.foto)) fotos.push([id, p.foto]);
        if (!p.foto && a && a.foto) set.push({ statement: 'DELETE FROM fotos WHERE producto_id = ?', values: [id] });
        const dif = p.stock - (a ? a.stock : 0);
        if (dif) stock.push([id, ts, dif, a ? origen : 'inicial']);
      }
      insertar(set, 'productos', ['id', 'orden', ...cols('productos')], productos, 'id', ['orden', ...cols('productos')]);
      insertar(set, 'fotos', ['producto_id', 'datos'], fotos, 'producto_id', ['datos']);
      insertar(set, 'stock_cambios', ['producto_id', 'ts', 'cambio', 'origen'], stock);

      const ventas = estado.sales.filter(s => cambio('ventas', s.id));
      insertar(set, 'ventas', ['id', ...cols('ventas')], ventas.map(s => [s.id, ...aFila('ventas', s, ['id', 'items'])]), 'id', ['pagada', 'anulada']);
      insertar(set, 'venta_items', ['venta_id', 'linea', ...cols('venta_items')],
        ventas.filter(s => !antes || !antes.ventas.has(s.id)).flatMap(s => s.items.map((it, i) => [s.id, i, ...aFila('venta_items', it)])));
      const anulables = (tabla, lista) => insertar(set, tabla, ['id', ...cols(tabla)],
        lista.filter(x => cambio(tabla, x.id)).map(x => [x.id, ...aFila(tabla, x, ['id'])]), 'id', ['anulado_en']);
      anulables('movimientos', [...estado.moves, ...estado.voidedMoves]);
      anulables('gastos', [...estado.expenses, ...estado.voidedExpenses]);

      if (todo && lista) set.push(LISTA);      // se borró con el resto de ajustes
      if (set.length) await lote(set);
      guardado = nuevo;
    }

    // Pasa a SQLite lo que estaba en localStorage y comprueba, leyéndolo de vuelta, que quedó idéntico.
    // Solo entonces lo da por bueno; antes de eso `leer()` devuelve null y la app sigue con lo anterior.
    async function migrarDesde(estado, ts) {
      await guardar(estado, { todo: true, ts });
      const copia = await leer({ sinTerminar: true });
      if (huella(copia) !== huella(estado)) throw new Error('La copia en SQLite no coincide con los datos originales.');
      try { await lote([LISTA]); } catch (e) {
        // Pudo fallar el aviso y no la escritura: se mira en la base antes de decidir
        let quedo;
        try { quedo = (await consultar('SELECT clave FROM ajustes WHERE clave = ?', ['_lista'])).length > 0; } catch (e2) { throw Object.assign(e, { incierto: true }); }
        if (!quedo) throw e;
      }
      lista = true;
    }

    return { abrir, leer, guardar, migrarDesde };
  }

  // El plugin solo existe dentro del APK.
  function plugin() {
    const c = typeof globalThis !== 'undefined' && globalThis.Capacitor;
    const nativo = c && c.isNativePlatform && c.isNativePlatform();
    return (nativo && c.Plugins && c.Plugins.CapacitorSQLite) || null;
  }

  return { crearAlmacen, plugin, huella, TABLAS };
});
