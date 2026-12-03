/* Caserito — capa de datos (API única).
   Frontend e IA usan SOLO estas funciones; nadie lee el almacenamiento directo.
   Contrato: docs/modelo-datos.md. Hoy guarda en localStorage (clave `caserito_v1`);
   después se cambia por SQLite sin tocar a quien la usa.

   Navegador:  <script src="src/data/datos.js"></script>
               const datos = CaseritoDatos.crearDatos();
   Node:       const { crearDatos } = require('./src/data/datos.js');
*/
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CaseritoDatos = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CLAVE = 'caserito_v1';
  const VERSION = 2;
  const METODOS = ['efectivo', 'yape', 'plin', 'fiado'];
  const TIPOS_MOV = ['in', 'out'];

  // ---------- Utilidades ----------
  // Las sumas de dinero se hacen en céntimos enteros para evitar errores de redondeo.
  const aCent = v => Math.round(Number(v) * 100);
  const aSoles = c => c / 100;
  const copia = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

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
    return { version: VERSION, shopName: 'Mi bodega', mode: 'simple', products: [], sales: [], moves: [], expenses: [] };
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
    for (const k of ['products', 'sales', 'moves', 'expenses']) if (!Array.isArray(estado[k])) estado[k] = [];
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
   * @param {Function} [opciones.semilla] devuelve el estado inicial si no hay datos (por defecto CASERITO_DEMO)
   * @param {Function} [opciones.ahora]   reloj, por defecto Date.now (para pruebas)
   */
  function crearDatos(opciones = {}) {
    const g = typeof globalThis !== 'undefined' ? globalThis : {};
    const storage = opciones.storage || g.localStorage;
    const semilla = opciones.semilla || g.CASERITO_DEMO || estadoVacio;
    const ahora = opciones.ahora || Date.now;
    if (!storage) throw error('SIN_ALMACEN', 'No hay dónde guardar los datos.');

    // S es una caché del JSON guardado. `ultimoRaw` es el texto del que salió S: si el almacén
    // cambió (otra pestaña u otra instancia escribió), se vuelve a leer antes de usarlo.
    let S = null;
    let ultimoRaw = null;

    function escribir(clave, valor) {
      try { storage.setItem(clave, valor); } catch (e) {
        throw error('SIN_ESPACIO', 'No se pudo guardar: el celular no tiene espacio para más datos.');
      }
    }

    // Si no se puede guardar, se descarta lo cambiado en memoria: la próxima lectura
    // vuelve a lo último que sí quedó guardado.
    function guardar() {
      const raw = JSON.stringify(S);
      try { escribir(CLAVE, raw); } catch (e) { S = null; ultimoRaw = null; throw e; }
      ultimoRaw = raw;
    }

    const esEstado = e => e !== null && typeof e === 'object' && !Array.isArray(e);

    function cargar() {
      const raw = storage.getItem(CLAVE);
      if (S && raw === ultimoRaw) return S;
      let estado = null;
      if (raw) {
        try { estado = JSON.parse(raw); } catch (e) { estado = null; }
        // No perder nada: lo ilegible se guarda aparte antes de empezar de nuevo.
        if (!esEstado(estado)) { escribir(CLAVE + '_corrupto_' + ahora(), raw); estado = null; }
      }
      if (!estado) {
        S = migrar(semilla());
        guardar();
        return S;
      }
      const versionAntes = estado.version === undefined ? 1 : estado.version;
      const migrado = migrar(estado);
      if (versionAntes !== migrado.version) {
        // Respaldo antes de migrar (se conserva uno por versión de origen).
        escribir(CLAVE + '_respaldo_v' + versionAntes, raw);
        S = migrado;
        guardar();
      } else {
        S = migrado;
        ultimoRaw = raw;
      }
      return S;
    }

    const producto = id => cargar().products.find(p => p.id === id);
    const venta = id => cargar().sales.find(s => s.id === id);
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
      const { categoria, soloStockBajo } = filtro || {};
      let lista = cargar().products;
      if (categoria) lista = lista.filter(p => p.cat === categoria);
      if (soloStockBajo) lista = lista.filter(p => p.stock <= p.min);
      return copia(lista);
    }

    function guardarProducto(datos) {
      if (!datos || typeof datos !== 'object') throw error('DATO_INVALIDO', 'Faltan los datos del producto.');
      const existente = datos.id ? producto(datos.id) : null;
      if (datos.id && !existente) throw error('NO_EXISTE', 'Ese producto no existe.');
      const p = Object.assign({ cat: 'Otros', min: 0, stock: 0 }, copia(existente), copia(datos));
      p.name = texto(p.name);
      p.cat = texto(p.cat) || 'Otros';
      for (const k of OPCIONALES_PRODUCTO) {
        if (p[k] === undefined || p[k] === null || p[k] === '') { delete p[k]; continue; }
        if (typeof p[k] !== 'string') throw error('DATO_INVALIDO', `El campo ${k} debe ser texto.`);
        if (k !== 'img') p[k] = p[k].trim();
      }
      if (p.img && !esImagenValida(p.img)) throw error('DATO_INVALIDO', 'La foto debe ser de la galería o una imagen de la app.');
      if (!p.name) throw error('DATO_INVALIDO', 'Escribe el nombre del producto.');
      if (!esDineroValido(p.cost)) throw error('DATO_INVALIDO', 'El costo debe ser un número de 0 a más.');
      if (!esDineroValido(p.price)) throw error('DATO_INVALIDO', 'El precio debe ser un número de 0 a más.');
      if (!esEnteroNoNeg(p.stock)) throw error('DATO_INVALIDO', 'El stock debe ser un número entero de 0 a más.');
      if (!esEnteroNoNeg(p.min)) throw error('DATO_INVALIDO', 'El mínimo debe ser un número entero de 0 a más.');
      p.cost = aSoles(aCent(p.cost));
      p.price = aSoles(aCent(p.price));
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

    // ---------- Ventas ----------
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
      const s = venta(id);
      if (!s) throw error('NO_EXISTE', 'Esa venta no existe.');
      if (s.voided) return; // ya anulada: no se devuelve el stock dos veces
      s.voided = true;
      for (const it of s.items) {
        const p = producto(it.pid);
        if (p) p.stock += it.qty; // si el producto fue eliminado, no hay a dónde devolver
      }
      guardar();
    }

    function cobrarFiado(ventaId) {
      const s = venta(ventaId);
      if (!s) throw error('NO_EXISTE', 'Esa venta no existe.');
      if (s.method !== 'fiado') throw error('NO_ES_FIADO', 'Esa venta no es fiada.');
      if (s.voided) throw error('ANULADA', 'Esa venta está anulada.');
      if (s.paid) return;
      s.paid = true;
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
      if (cost !== undefined && cost !== null && cost !== '') {
        if (type !== 'in') throw error('DATO_INVALIDO', 'El costo solo se actualiza cuando llega mercadería.');
        if (!esDineroValido(cost)) throw error('DATO_INVALIDO', 'El costo debe ser un número de 0 a más.');
        p.cost = aSoles(aCent(cost));
      }
      const m = { id: uid('m'), ts: ahora(), pid, type, qty, note: texto(note) };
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

    return {
      listarProductos, guardarProducto,
      registrarVenta, anularVenta, cobrarFiado,
      registrarMovimiento, registrarGasto,
      resumen, estadisticasProductos, stockBajo, fiadosPendientes,
    };
  }

  return { crearDatos, migrar, VERSION, CLAVE };
});
