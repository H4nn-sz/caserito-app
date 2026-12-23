/* Caserito — capa de datos (API única).
   Frontend e IA usan SOLO estas funciones; nadie lee el almacenamiento directo.
   Contrato: docs/modelo-datos.md. En la web guarda en localStorage (clave `caserito_v1`);
   en la app de Android, en SQLite (src/data/sqlite.js). Todas las funciones devuelven una Promesa.

   Navegador:  <script src="src/data/datos.js"></script>
               const datos = CaseritoDatos.crearDatos();
               const venta = await datos.registrarVenta({ ... });
   Node:       const { crearDatos } = require('./src/data/datos.js');
*/
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CaseritoDatos = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CLAVE = 'caserito_v1';
  const MARCA_SQLITE = 'caserito_sqlite'; // en localStorage: este celular ya guarda en SQLite
  const VERSION = 2;
  const METODOS = ['efectivo', 'yape', 'plin', 'fiado'];
  const TIPOS_MOV = ['in', 'out'];
  const MODOS = ['simple', 'completo'];
  // Lo quitado o anulado no se borra: se pasa a estas listas, fuera de las que se leen a diario.
  const LISTAS = ['products', 'sales', 'moves', 'expenses', 'removedProducts', 'voidedMoves', 'voidedExpenses'];

  // ---------- Utilidades ----------
  // Las sumas de dinero se hacen en céntimos enteros para evitar errores de redondeo.
  const aCent = v => Math.round(Number(v) * 100);
  const aSoles = c => c / 100;
  const copia = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
  // UUID, para que dos celulares nunca creen el mismo id (sin https el navegador no lo ofrece: se arma uno parecido).
  const uid = p => p + (globalThis.crypto && globalThis.crypto.randomUUID ? globalThis.crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  // Copia de los parámetros tal cual (sin pasar por JSON, que cambiaría NaN por null).
  function clonar(v) {
    if (Array.isArray(v)) return v.map(clonar);
    if (v === null || typeof v !== 'object') return v;
    return Object.fromEntries(Object.keys(v).map(k => [k, clonar(v[k])]));
  }

  function error(codigo, mensaje) {
    const e = new Error(mensaje);
    e.name = 'ErrorDatos';
    e.codigo = codigo;
    return e;
  }
  const esEnteroNoNeg = n => Number.isInteger(n) && n >= 0;
  const esEnteroPos = n => Number.isInteger(n) && n > 0;
  const DINERO_MAX = 1e7; // S/ 10 millones: tope razonable para una bodega
  const esDineroValido = n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n < DINERO_MAX;
  const texto = v => (typeof v === 'string' ? v.trim() : '');
  const OPCIONALES_PRODUCTO = ['sku', 'brand', 'size', 'img', 'barcode'];
  // Foto: ruta local (img/…) o foto tomada en el celular (data:image/…). Nada de enlaces externos:
  // la app funciona sin internet y no debe cargar nada de fuera.
  const esImagenValida = v => /^data:image\//i.test(v) || !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(v);

  function estadoVacio() {
    const estado = { version: VERSION, shopName: 'Mi bodega', mode: 'simple' };
    for (const k of LISTAS) estado[k] = [];
    return estado;
  }

  // ---------- Migraciones ----------
  // Cada paso lleva el estado de la versión N a la N+1. No borra nada.
  const PASOS = {
    // v1 → v2: las ventas se anulan con `voided` en vez de borrarse.
    1: estado => {
      for (const s of estado.sales || []) if (typeof s.voided !== 'boolean') s.voided = false;
      estado.version = 2;
    },
  };

  /** Devuelve una copia del estado llevada a la versión actual. */
  function migrar(estadoOriginal) {
    const estado = copia(estadoOriginal);
    if (!estado || typeof estado !== 'object') throw error('ESTADO_INVALIDO', 'Los datos guardados no son válidos.');
    for (const k of LISTAS) if (!Array.isArray(estado[k])) estado[k] = [];
    if (estado.version === undefined) estado.version = 1;
    if (estado.version > VERSION) {
      throw error('VERSION_FUTURA', `Los datos son de una versión más nueva de Caserito (${estado.version}). Actualiza la app.`);
    }
    while (estado.version < VERSION) {
      const paso = PASOS[estado.version];
      if (!paso) throw error('SIN_MIGRACION', `No hay migración desde la versión ${estado.version}.`);
      paso(estado);
    }
    return estado;
  }

  // ---------- Fábrica ----------
  /**
   * @param {object} [opciones]
   * @param {Storage} [opciones.storage]  por defecto localStorage
   * @param {Function} [opciones.demo]    devuelve los datos de demostración (por defecto CASERITO_DEMO)
   * @param {Function} [opciones.semilla] devuelve el estado inicial si no hay datos (por defecto la demo)
   * @param {object[]} [opciones.catalogo] para renovar fotos (por defecto CASERITO_CATALOGO)
   * @param {Function} [opciones.ahora]   reloj, por defecto Date.now (para pruebas)
   * @param {object} [opciones.sqlite]    almacén de src/data/sqlite.js (por defecto, si la app corre en Android)
   */
  function crearDatos(opciones = {}) {
    const g = typeof globalThis !== 'undefined' ? globalThis : {};
    const storage = opciones.storage || g.localStorage;
    const demo = opciones.demo || g.CASERITO_DEMO;
    const semilla = opciones.semilla || demo || estadoVacio;
    const catalogo = opciones.catalogo || g.CASERITO_CATALOGO || [];
    const ahora = opciones.ahora || Date.now;
    if (!storage) throw error('SIN_ALMACEN', 'No hay dónde guardar los datos.');
    const pluginSQLite = !opciones.sqlite && !opciones.storage && g.CaseritoSQLite && g.CaseritoSQLite.plugin();
    let sqlite = opciones.sqlite || (pluginSQLite ? g.CaseritoSQLite.crearAlmacen(pluginSQLite) : null);
    let nuevo = false;         // true si en este celular no había nada guardado
    let enSQLite = false;      // true cuando SQLite ya es la fuente de los datos
    let porGuardar = null;     // { todo, despues } de la operación en curso: se escribe en SQLite al terminarla

    // S es una caché del JSON guardado. `ultimoRaw` es el texto del que salió S: si el almacén
    // cambió (otra pestaña u otra instancia escribió), se vuelve a leer antes de usarlo.
    let S = null;
    let ultimoRaw = null;
    let respaldoPendiente = null; // [clave, texto] que falta guardar antes de pisar datos migrados

    function escribir(clave, valor) {
      try { storage.setItem(clave, valor); } catch (e) {
        throw error('SIN_ESPACIO', 'No se pudo guardar: el celular no tiene espacio para más datos.');
      }
    }

    function olvidar() { S = null; ultimoRaw = null; respaldoPendiente = null; porGuardar = null; }

    // Las copias de seguridad son un extra: NUNCA pueden impedir que se guarde una venta.
    const sinFotos = raw => JSON.stringify(JSON.parse(raw, (k, v) => (k === 'img' && typeof v === 'string' && v.startsWith('data:') ? undefined : v)));

    function respaldar(clave, raw) {
      try { storage.setItem(clave, raw); return; } catch (e) { /* no cabe completa */ }
      // Sin las fotos de cámara ocupa mucho menos (las fotos no cambian al migrar).
      try { storage.setItem(clave, sinFotos(raw)); } catch (e) { /* se sigue sin copia */ }
    }

    // Todas las copias guardadas aparte (respaldos y datos ilegibles).
    function copiasGuardadas() {
      const claves = new Set([CLAVE + '_respaldo_v1', CLAVE + '_respaldo_demo']);
      for (let i = 0; i < (storage.length || 0); i++) {
        const k = storage.key(i);
        if (k && k.startsWith(CLAVE + '_')) claves.add(k);
      }
      return [...claves];
    }

    // Si no se puede guardar, se descarta lo cambiado en memoria: la próxima lectura
    // vuelve a lo último que sí quedó guardado.
    function guardar() {
      if (enSQLite) { porGuardar = porGuardar || { todo: false }; return; }
      const raw = JSON.stringify(S);
      if (respaldoPendiente) { respaldar(...respaldoPendiente); respaldoPendiente = null; }
      try {
        try { escribir(CLAVE, raw); } catch (e) {
          // Falta espacio: se sueltan las copias de versiones anteriores y se reintenta.
          copiasGuardadas().filter(k => k.startsWith(CLAVE + '_respaldo_')).forEach(k => storage.removeItem(k));
          escribir(CLAVE, raw);
        }
      } catch (e) { olvidar(); throw e; }
      ultimoRaw = raw;
    }

    // Reemplaza todo el estado; si no se puede guardar, queda el anterior.
    function reemplazar(estado) {
      S = estado;
      respaldoPendiente = null;
      if (enSQLite) porGuardar = { todo: true };
      guardar();
      return S;
    }

    const esEstado = e => e !== null && typeof e === 'object' && !Array.isArray(e);

    // Demos viejas que la app reemplaza por la actual (gaseosas que no existen en tiendas).
    const esDemoAntigua = e => (e.demo ? e.demo < 3
      : Array.isArray(e.products) && e.products.some(p => p && p.name === 'Gaseosa amarilla 500 ml'));

    // Arreglos que la app hacía al abrir. Devuelve true si cambió algo.
    function ponerAlDia(estado) {
      let cambio = false;
      if (estado.demo && estado.ownerName === undefined) { estado.ownerName = 'Rosa'; cambio = true; }
      if (!catalogo.length) return cambio;
      // Las fotos del catálogo se renuevan solas (salvo las tomadas con la cámara).
      for (const p of estado.products) {
        if (!p.sku || String(p.img || '').startsWith('data:')) continue;
        const c = catalogo.find(x => x.sku === p.sku);
        const img = (c && c.img) || '';
        if (img === (p.img || '')) continue;
        if (img) p.img = img; else delete p.img;
        cambio = true;
      }
      return cambio;
    }

    // "Borrar todo" borra también las copias (tienen fiados con nombres), pero solo cuando lo nuevo ya quedó guardado.
    function borrarCopias() {
      const borrar = () => copiasGuardadas().concat(enSQLite ? CLAVE : []).forEach(k => storage.removeItem(k));
      if (enSQLite) porGuardar.despues = borrar; else borrar();
    }

    // Deja anotado que los datos viven en SQLite: si un día no abre, no se muestran datos viejos como si fueran los de hoy.
    function marcarSQLite() {
      if (storage.getItem(MARCA_SQLITE)) return;
      const cuando = String(ahora());        // la fecha dice de cuándo es la copia que queda en localStorage
      try { storage.setItem(MARCA_SQLITE, cuando); } catch (e) {
        storage.removeItem(CLAVE); // almacén lleno: lo que había ya está comprobado en SQLite
        storage.setItem(MARCA_SQLITE, cuando);
      }
    }

    // Antes de cada operación: que S esté leído de SQLite. La primera vez pasa a SQLite lo que hubiera en localStorage;
    // si algo no cuadra, se sigue con localStorage y se vuelve a intentar la próxima vez que se abra la app.
    async function preparar() {
      if (!sqlite || (enSQLite && S)) return;
      let leido = null;
      if (!enSQLite) {
        try {
          await sqlite.abrir();
          leido = await sqlite.leer();
          // Ya se había pasado a SQLite y la base llega vacía (Android la recrea si se daña): no es una primera vez.
          if (!leido && storage.getItem(MARCA_SQLITE)) throw error('SIN_DATOS', 'No encontramos los datos de tu bodega en este celular. Puede que el archivo se haya dañado.');
          if (!leido) await sqlite.migrarDesde(cargar(), ahora());
        } catch (e) {
          if (e.name === 'ErrorDatos') throw e;
          // No se sabe si la migración quedó terminada: seguir en localStorage podría perder las ventas de hoy
          if (e.incierto) throw error('SIN_ABRIR', 'No se pudieron abrir tus datos. Cierra la app y vuelve a entrar. No se borró nada.');
          console.warn('SQLite no disponible:', e && e.message);
          if (storage.getItem(MARCA_SQLITE)) throw error('SIN_ABRIR', 'No se pudieron abrir tus datos. Cierra la app y vuelve a entrar. No se borró nada.');
          sqlite = null;
          return;
        }
        enSQLite = true;
        marcarSQLite();
        if (!leido) return; // recién migrado: S ya es lo mismo que quedó en SQLite
      } else {
        try { leido = await sqlite.leer(); } catch (e) { /* se avisa abajo */ }
        if (!leido) throw error('SIN_ABRIR', 'No se pudieron leer tus datos. Cierra la app y vuelve a entrar. No se borró nada.');
      }
      const versionAntes = leido.version;
      S = migrar(leido);
      const cambio = ponerAlDia(S);
      if (S.version !== versionAntes) porGuardar = { todo: true };
      else if (cambio) porGuardar = { todo: false };
    }

    // Después de cada operación: escribir en SQLite lo que cambió. Si falla, la próxima lectura vuelve a lo guardado.
    async function persistir(origen) {
      if (!porGuardar) return;
      const { todo, despues } = porGuardar;
      porGuardar = null;
      try { await sqlite.guardar(S, { todo, origen, ts: ahora() }); } catch (e) {
        console.warn('No se pudo guardar en SQLite:', e && e.message);
        throw /full|no space/i.test(String(e && e.message))
          ? error('SIN_ESPACIO', 'No se pudo guardar: el celular no tiene espacio para más datos.')
          : error('SIN_GUARDAR', 'No se pudo guardar. Intenta de nuevo.');
      }
      if (despues) despues();
    }

    function cargar() {
      if (enSQLite) return S;
      const raw = storage.getItem(CLAVE);
      if (S && raw === ultimoRaw) return S;
      olvidar();
      let estado = null;
      if (raw) {
        try { estado = JSON.parse(raw); } catch (e) { estado = null; }
        // No perder nada: lo ilegible se guarda aparte antes de empezar de nuevo.
        if (!esEstado(estado)) { escribir(CLAVE + '_corrupto_' + ahora(), raw); estado = null; }
      }
      if (!estado) { nuevo = !raw; return reemplazar(migrar(semilla())); }

      if (demo && esDemoAntigua(estado)) {
        try {
          escribir(CLAVE + '_respaldo_demo', raw);
          return reemplazar(migrar(demo()));
        } catch (e) {
          if (e.codigo !== 'SIN_ESPACIO') throw e;
          olvidar(); // sin espacio: se sigue con lo que había
        }
      }

      const versionAntes = estado.version === undefined ? 1 : estado.version;
      const migrado = migrar(estado);
      const cambio = ponerAlDia(migrado) || versionAntes !== migrado.version;
      S = migrado;
      ultimoRaw = raw;
      // Respaldo antes de migrar (se conserva uno por versión de origen).
      if (versionAntes !== migrado.version) respaldoPendiente = [CLAVE + '_respaldo_v' + versionAntes, raw];
      if (cambio) {
        try { guardar(); } catch (e) {
          // Sin espacio para guardar el cambio: igual se puede leer. Se reintenta en la próxima escritura.
          S = migrado;
          ultimoRaw = raw;
          if (versionAntes !== migrado.version) respaldoPendiente = [CLAVE + '_respaldo_v' + versionAntes, raw];
        }
      }
      return S;
    }

    const producto = id => cargar().products.find(p => p.id === id);
    const quitado = id => cargar().removedProducts.find(p => p.id === id);
    // Para devolver o descontar stock también cuenta un producto quitado (así, si vuelve, cuadra).
    const conStock = id => producto(id) || quitado(id);
    const venta = id => cargar().sales.find(s => s.id === id);
    function ventaExistente(id) {
      const s = venta(id);
      if (!s) throw error('NO_EXISTE', 'Esa venta no existe.');
      return s;
    }
    function fiado(id) {
      const s = ventaExistente(id);
      if (s.method !== 'fiado') throw error('NO_ES_FIADO', 'Esa venta no es fiada.');
      if (s.voided) throw error('ANULADA', 'Esa venta está anulada.');
      return s;
    }
    const entre = (ts, desde, hasta) => ts >= desde && ts < hasta;
    function limite(v, siFalta, nombre) {
      if (v === undefined || v === null) return siFalta;
      if (typeof v !== 'number' || !Number.isFinite(v)) throw error('DATO_INVALIDO', `La fecha "${nombre}" no es válida.`);
      return v;
    }
    function rango(periodo) {
      const { desde, hasta } = periodo || {};
      return [limite(desde, -Infinity, 'desde'), limite(hasta, Infinity, 'hasta')];
    }
    const ventasValidas = (desde, hasta) => cargar().sales.filter(s => !s.voided && entre(s.ts, desde, hasta));

    // ---------- Productos ----------
    function listarProductos(filtro) {
      const { categoria, soloStockBajo, incluirEliminados } = filtro || {};
      let lista = cargar().products;
      if (incluirEliminados) lista = lista.concat(cargar().removedProducts);
      if (categoria) lista = lista.filter(p => p.cat === categoria);
      if (soloStockBajo) lista = lista.filter(p => p.stock <= p.min);
      return copia(lista);
    }

    function guardarProducto(datos) {
      if (!datos || typeof datos !== 'object') throw error('DATO_INVALIDO', 'Faltan los datos del producto.');
      const existente = datos.id ? producto(datos.id) : null;
      if (datos.id && !existente) throw error('NO_EXISTE', 'Ese producto no existe.');
      const p = Object.assign({ cat: 'Otros', min: 0, stock: 0 }, copia(existente), copia(datos));
      delete p.deletedAt;
      delete p.deletedIndex;
      // Un dato antiguo que no se está cambiando no impide guardar lo demás.
      const revisar = k => !existente || p[k] !== existente[k];
      p.name = texto(p.name);
      p.cat = texto(p.cat) || 'Otros';
      for (const k of OPCIONALES_PRODUCTO) {
        if (p[k] === undefined || p[k] === null || p[k] === '') { delete p[k]; continue; }
        if (typeof p[k] !== 'string') throw error('DATO_INVALIDO', `El campo ${k} debe ser texto.`);
        if (k !== 'img') p[k] = p[k].trim();
      }
      if (p.img && revisar('img') && !esImagenValida(p.img)) throw error('DATO_INVALIDO', 'La foto debe ser de la galería o una imagen de la app.');
      if (!p.name) throw error('DATO_INVALIDO', 'Escribe el nombre del producto.');
      if (revisar('cost') && !esDineroValido(p.cost)) throw error('DATO_INVALIDO', 'El costo debe ser un número de 0 a más.');
      if (revisar('price') && !esDineroValido(p.price)) throw error('DATO_INVALIDO', 'El precio debe ser un número de 0 a más.');
      if (revisar('stock') && !esEnteroNoNeg(p.stock)) throw error('DATO_INVALIDO', 'El stock debe ser un número entero de 0 a más.');
      if (revisar('min') && !esEnteroNoNeg(p.min)) throw error('DATO_INVALIDO', 'El mínimo debe ser un número entero de 0 a más.');
      if (revisar('cost')) p.cost = aSoles(aCent(p.cost));
      if (revisar('price')) p.price = aSoles(aCent(p.price));
      if (existente) {
        for (const k of Object.keys(existente)) if (!(k in p)) delete existente[k];
        Object.assign(existente, p);
      } else {
        p.id = uid('p');
        cargar().products.push(p);
      }
      guardar();
      return copia(existente || p);
    }

    const comoLista = ids => {
      const lista = [...new Set(Array.isArray(ids) ? ids : [ids])];
      if (!lista.length || lista.some(id => typeof id !== 'string' || !id)) throw error('DATO_INVALIDO', 'Elige al menos un producto.');
      return lista;
    };

    function eliminarProducto(ids) {
      const lista = comoLista(ids);
      for (const id of lista) if (!conStock(id)) throw error('NO_EXISTE', 'Ese producto no existe.');
      const estado = cargar();
      // Posiciones antes de quitar nada, para poder devolver cada uno a su sitio.
      const quitar = lista.map(id => estado.products.findIndex(p => p.id === id)).filter(i => i >= 0).sort((a, b) => b - a);
      if (!quitar.length) return;
      const cuando = ahora();
      for (const i of quitar) {
        const [p] = estado.products.splice(i, 1);
        estado.removedProducts.push(Object.assign(p, { deletedAt: cuando, deletedIndex: i }));
      }
      guardar();
    }

    function restaurarProducto(ids) {
      const lista = comoLista(ids);
      for (const id of lista) if (!conStock(id)) throw error('NO_EXISTE', 'Ese producto no existe.');
      const estado = cargar();
      const vuelven = lista.map(quitado).filter(Boolean).sort((a, b) => a.deletedIndex - b.deletedIndex);
      if (!vuelven.length) return;
      for (const p of vuelven) {
        estado.removedProducts.splice(estado.removedProducts.indexOf(p), 1);
        estado.products.splice(Math.min(p.deletedIndex, estado.products.length), 0, p);
        delete p.deletedAt;
        delete p.deletedIndex;
      }
      guardar();
    }

    function renombrarCategoria(anterior, nueva, opcionesRenombrar) {
      const de = texto(anterior), a = texto(nueva);
      const { ids } = opcionesRenombrar || {};
      if (!de || !a) throw error('DATO_INVALIDO', 'Escribe el nombre de la categoría.');
      if (ids !== undefined && ids !== null && !Array.isArray(ids)) throw error('DATO_INVALIDO', 'La lista de productos no es válida.');
      const enCategoria = cargar().products.filter(p => texto(p.cat) === de);
      if (!ids && !enCategoria.length) throw error('NO_EXISTE', 'Esa categoría no existe.');
      const cambian = de === a ? [] : enCategoria.filter(p => !ids || ids.includes(p.id));
      for (const p of cambian) p.cat = a;
      if (cambian.length) guardar();
      return { anterior: de, nueva: a, ids: cambian.map(p => p.id) };
    }

    // ---------- Ventas ----------
    function listarVentas(filtro) {
      const { incluirAnuladas } = filtro || {};
      const [desde, hasta] = rango(filtro);
      return copia(cargar().sales.filter(s => (incluirAnuladas || !s.voided) && entre(s.ts, desde, hasta)));
    }

    function obtenerVenta(id) { return copia(ventaExistente(id)); }

    function registrarVenta(datos) {
      const { items, method, customer } = datos || {};
      if (!METODOS.includes(method)) throw error('DATO_INVALIDO', 'Elige cómo te pagaron: efectivo, Yape, Plin o fiado.');
      if (!Array.isArray(items) || !items.length) throw error('DATO_INVALIDO', 'La venta no tiene productos.');
      const cliente = texto(customer);
      if (method === 'fiado' && !cliente) throw error('DATO_INVALIDO', 'Escribe el nombre para el cuaderno de fiados.');

      // Juntar cantidades por producto y validar stock antes de tocar nada.
      const porProducto = new Map();
      for (const it of items) {
        const p = producto(it && it.pid);
        if (!p) throw error('NO_EXISTE', 'Uno de los productos ya no existe.');
        if (!esEnteroPos(it.qty)) throw error('DATO_INVALIDO', `La cantidad de ${p.name} debe ser un número entero mayor a 0.`);
        porProducto.set(p.id, (porProducto.get(p.id) || 0) + it.qty);
      }
      for (const [pid, qty] of porProducto) {
        const p = producto(pid);
        if (qty > p.stock) throw error('SIN_STOCK', `Solo quedan ${p.stock} de ${p.name}.`);
      }

      // Precio y costo se congelan al momento de vender.
      const lineas = [...porProducto].map(([pid, qty]) => {
        const p = producto(pid);
        return { pid, qty, price: p.price, cost: p.cost };
      });
      const totalCent = lineas.reduce((s, it) => s + it.qty * aCent(it.price), 0);
      const sale = { id: uid('s'), ts: ahora(), items: lineas, total: aSoles(totalCent), method, voided: false };
      if (cliente) sale.customer = cliente;
      if (method === 'fiado') sale.paid = false;

      for (const it of lineas) producto(it.pid).stock -= it.qty;
      cargar().sales.push(sale);
      guardar();
      return copia(sale);
    }

    function anularVenta(id) {
      const s = ventaExistente(id);
      if (s.voided) return; // ya anulada: no se devuelve el stock dos veces
      s.voided = true;
      for (const it of s.items) {
        const p = conStock(it.pid);
        if (p) p.stock += it.qty;
      }
      guardar();
    }

    // Deshace una anulación: la venta vuelve a contar y se descuenta el stock otra vez.
    function restaurarVenta(id) {
      const s = ventaExistente(id);
      if (!s.voided) return;
      const porProducto = new Map();
      for (const it of s.items) porProducto.set(it.pid, (porProducto.get(it.pid) || 0) + it.qty);
      for (const [pid, qty] of porProducto) {
        const p = conStock(pid);
        if (p && qty > p.stock) throw error('SIN_STOCK', `No se puede recuperar la venta: solo quedan ${p.stock} de ${p.name}.`);
      }
      for (const [pid, qty] of porProducto) {
        const p = conStock(pid);
        if (p) p.stock -= qty;
      }
      s.voided = false;
      guardar();
    }

    function cobrarFiado(ventaId) {
      const s = fiado(ventaId);
      if (s.paid) return;
      s.paid = true;
      guardar();
    }

    function deshacerCobro(ventaId) {
      const s = fiado(ventaId);
      if (!s.paid) return;
      s.paid = false;
      guardar();
    }

    // ---------- Inventario y gastos ----------
    function registrarMovimiento(datos) {
      const { pid, type, qty, note, cost } = datos || {};
      const p = producto(pid);
      if (!p) throw error('NO_EXISTE', 'Ese producto no existe.');
      if (!TIPOS_MOV.includes(type)) throw error('DATO_INVALIDO', 'El movimiento debe ser entrada o salida.');
      if (!esEnteroPos(qty)) throw error('DATO_INVALIDO', 'La cantidad debe ser un número entero mayor a 0.');
      if (type === 'out' && qty > p.stock) throw error('SIN_STOCK', `No puedes sacar más de ${p.stock}.`);
      const m = { id: uid('m'), ts: ahora(), pid, type, qty, note: texto(note) };
      if (cost !== undefined && cost !== null && cost !== '') {
        if (type !== 'in') throw error('DATO_INVALIDO', 'El costo solo se actualiza cuando llega mercadería.');
        if (!esDineroValido(cost)) throw error('DATO_INVALIDO', 'El costo debe ser un número de 0 a más.');
        m.prevCost = p.cost;
        m.cost = p.cost = aSoles(aCent(cost));
      }
      p.stock += type === 'in' ? qty : -qty;
      cargar().moves.push(m);
      guardar();
      return copia(m);
    }

    function registrarGasto(datos) {
      const { concept, amount } = datos || {};
      const c = texto(concept);
      if (!c) throw error('DATO_INVALIDO', 'Escribe en qué gastaste.');
      if (!esDineroValido(amount) || aCent(amount) <= 0) throw error('DATO_INVALIDO', 'El monto debe ser mayor a 0.');
      const gasto = { id: uid('g'), ts: ahora(), concept: c, amount: aSoles(aCent(amount)) };
      cargar().expenses.push(gasto);
      guardar();
      return copia(gasto);
    }

    function deshacerMovimiento(id) {
      const estado = cargar();
      const i = estado.moves.findIndex(m => m.id === id);
      if (i < 0) {
        if (estado.voidedMoves.some(m => m.id === id)) return;
        throw error('NO_EXISTE', 'Ese movimiento no existe.');
      }
      const m = estado.moves[i];
      const p = conStock(m.pid);
      if (p) {
        if (m.type === 'in' && m.qty > p.stock) {
          throw error('SIN_STOCK', `No se puede deshacer: de ${p.name} solo quedan ${p.stock}.`);
        }
        p.stock += m.type === 'in' ? -m.qty : m.qty;
        // El costo vuelve al anterior solo si nadie lo cambió después.
        if (m.prevCost !== undefined && p.cost === m.cost) p.cost = m.prevCost;
      }
      estado.moves.splice(i, 1);
      estado.voidedMoves.push(Object.assign(m, { voidedAt: ahora() }));
      guardar();
    }

    function anularGasto(id) {
      const estado = cargar();
      const i = estado.expenses.findIndex(e => e.id === id);
      if (i < 0) {
        if (estado.voidedExpenses.some(e => e.id === id)) return;
        throw error('NO_EXISTE', 'Ese gasto no existe.');
      }
      const [gasto] = estado.expenses.splice(i, 1);
      estado.voidedExpenses.push(Object.assign(gasto, { voidedAt: ahora() }));
      guardar();
    }

    function listarMovimientos(filtro) {
      const { pid } = filtro || {};
      const [desde, hasta] = rango(filtro);
      return copia(cargar().moves.filter(m => (!pid || m.pid === pid) && entre(m.ts, desde, hasta)));
    }

    function listarGastos(periodo) {
      const [desde, hasta] = rango(periodo);
      return copia(cargar().expenses.filter(e => entre(e.ts, desde, hasta)));
    }

    // ---------- Ajustes, copia de seguridad y reinicio ----------
    function leerAjustes() {
      const e = cargar();
      return {
        shopName: e.shopName || '',
        ownerName: e.ownerName || '',
        mode: e.mode === 'completo' ? 'completo' : 'simple',
        hideAmounts: !!e.hideAmounts,
        demo: !!e.demo,
      };
    }

    function guardarAjustes(cambios) {
      if (!cambios || typeof cambios !== 'object') throw error('DATO_INVALIDO', 'Faltan los ajustes.');
      const nuevos = {};
      for (const [k, v] of Object.entries(cambios)) {
        if (v === undefined) continue;
        if (k === 'shopName') {
          if (!texto(v)) throw error('DATO_INVALIDO', 'Escribe el nombre de tu bodega.');
          nuevos[k] = texto(v);
        } else if (k === 'ownerName') {
          if (v !== null && typeof v !== 'string') throw error('DATO_INVALIDO', 'El nombre debe ser texto.');
          nuevos[k] = texto(v);
        } else if (k === 'mode') {
          if (!MODOS.includes(v)) throw error('DATO_INVALIDO', 'Esa vista no existe.');
          nuevos[k] = v;
        } else if (k === 'hideAmounts') {
          if (typeof v !== 'boolean') throw error('DATO_INVALIDO', 'Ocultar montos debe ser sí o no.');
          nuevos[k] = v;
        } else {
          throw error('DATO_INVALIDO', `No existe el ajuste "${k}".`);
        }
      }
      Object.assign(cargar(), nuevos);
      guardar();
      return leerAjustes();
    }

    /** true si en este celular no había nada guardado: es el primer arranque. */
    function esNuevo() { cargar(); return nuevo; }

    function exportarDatos() { return copia(cargar()); }

    function restaurarDemo() {
      if (!demo) throw error('SIN_DEMO', 'No hay datos de demostración.');
      cargar(); // así no se toca nada si los datos son de una versión más nueva
      reemplazar(migrar(demo()));
      borrarCopias();
    }

    // Deshacer de "borrar todo" y "datos de ejemplo": vuelve a lo exportado justo antes.
    function restaurarCopia(estado) {
      reemplazar(migrar(copia(estado)));
    }

    function empezarDeCero() {
      const { shopName, ownerName } = cargar();
      reemplazar(Object.assign(estadoVacio(), { demo: 0, shopName }, ownerName === undefined ? {} : { ownerName }));
      borrarCopias();
    }

    // ---------- Consultas (cálculos oficiales) ----------
    function resumen(periodo) {
      const [desde, hasta] = rango(periodo);
      const lista = ventasValidas(desde, hasta);
      let totalC = 0, costC = 0;
      for (const s of lista) for (const it of s.items) {
        totalC += it.qty * aCent(it.price);
        costC += it.qty * aCent(it.cost);
      }
      const gastosC = cargar().expenses.filter(e => entre(e.ts, desde, hasta)).reduce((s, e) => s + aCent(e.amount), 0);
      return {
        total: aSoles(totalC),
        cost: aSoles(costC),
        profit: aSoles(totalC - costC),
        count: lista.length,
        avg: lista.length ? aSoles(Math.round(totalC / lista.length)) : 0,
        gastos: aSoles(gastosC),
      };
    }

    function estadisticasProductos(periodo) {
      const [desde, hasta] = rango(periodo);
      const m = new Map(cargar().products.map(p => [p.id, { p, qty: 0, totalC: 0, profitC: 0 }]));
      for (const s of ventasValidas(desde, hasta)) for (const it of s.items) {
        const r = m.get(it.pid);
        if (!r) continue;
        r.qty += it.qty;
        r.totalC += it.qty * aCent(it.price);
        r.profitC += it.qty * (aCent(it.price) - aCent(it.cost));
      }
      return [...m.values()].map(r => ({ producto: copia(r.p), qty: r.qty, total: aSoles(r.totalC), profit: aSoles(r.profitC) }));
    }

    function stockBajo() {
      const ratio = p => (p.min > 0 ? p.stock / p.min : 0);
      return copia(cargar().products.filter(p => p.stock <= p.min).sort((a, b) => ratio(a) - ratio(b)));
    }

    function fiadosPendientes() {
      return copia(cargar().sales.filter(s => s.method === 'fiado' && !s.paid && !s.voided));
    }

    const api = {
      listarProductos, guardarProducto, eliminarProducto, restaurarProducto, renombrarCategoria,
      listarVentas, obtenerVenta, registrarVenta, anularVenta, deshacerVenta: anularVenta, restaurarVenta,
      cobrarFiado, deshacerCobro, fiadosPendientes,
      listarMovimientos, registrarMovimiento, deshacerMovimiento,
      listarGastos, registrarGasto, anularGasto,
      resumen, estadisticasProductos, stockBajo,
      leerAjustes, guardarAjustes, esNuevo, exportarDatos, restaurarDemo, empezarDeCero, restaurarCopia,
    };

    // Las operaciones se atienden de una en una, en el orden en que se piden (aunque no se esperen).
    // Los parámetros se copian al llamar: cambiarlos después (ej. vaciar la canasta) no afecta.
    let cola = Promise.resolve();
    const enCola = (nombre, fn) => (...args) => {
      const recibidos = clonar(args);
      const resultado = cola.then(async () => {
        let guardando = false;
        try {
          await preparar();
          const r = fn(...recibidos);
          guardando = true;
          await persistir(nombre);
          return r;
        } catch (e) {
          if (guardando || porGuardar || e.name !== 'ErrorDatos') olvidar(); // nada a medias en memoria
          throw e;
        }
      });
      cola = resultado.catch(() => {});
      return resultado;
    };
    return Object.fromEntries(Object.entries(api).map(([nombre, fn]) => [nombre, enCola(nombre, fn)]));
  }

  // Salida del error SIN_DATOS: la copia de antes de pasar a SQLite, si todavía está, y volver a empezar desde ella
  // (o desde cero). La pantalla pregunta antes: esa copia es vieja.
  const copiaAnterior = (storage = globalThis.localStorage) => (storage.getItem(CLAVE) ? { ts: Number(storage.getItem(MARCA_SQLITE)) || null } : null);
  const soltarSQLite = (storage = globalThis.localStorage) => storage.removeItem(MARCA_SQLITE);

  return { crearDatos, migrar, copiaAnterior, soltarSQLite, VERSION, CLAVE, MARCA_SQLITE };
});
