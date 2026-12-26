/* Caserito — prototipo. Los datos viven en el celular y se usan solo con la API de src/data/. */
(function () {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const view = $('#view');

  // ---------- Íconos de línea (24×24) ----------
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.5 12h11.5L21 7H6.2"/>',
    calc: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 6.5h8M8 11h.01M12 11h.01M16 11h.01M8 14.5h.01M12 14.5h.01M16 14.5h.01M8 18h.01M12 18h.01M16 18h.01"/>',
    spark: '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5h.01"/>',
    gear: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    in: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    out: '<path d="M12 15V3M7 8l5-5 5 5M4 20h16"/>',
    receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    book: '<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z"/><path d="M9 7h6M9 11h4"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    chevd: '<path d="m6 9 6 6 6-6"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    trend: '<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
    tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8v8M11 8v8M14 8v8M17 8v8"/>',
    store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9h18v1.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 13v8h14v-8M10 21v-5h4v5"/>',
    folder: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
    back: '<path d="M21 5H9l-6 7 6 7h12z"/><path d="m12 9 6 6M18 9l-6 6"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>',
  };
  const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  document.querySelectorAll('[data-ic]').forEach(el => { el.insertAdjacentHTML('afterbegin', ic(el.dataset.ic)); });

  // ---------- Datos ----------
  // Todo se lee y se escribe con la API de src/data/ (docs/modelo-datos.md). `S` es una copia solo para pintar:
  // nunca se modifica a mano; se vuelve a pedir después de cada escritura.
  let datos = null;                              // una sola instancia en toda la app
  let S = null;                                  // null hasta que los datos estén cargados
  async function recargar() {
    const [ajustes, products, sales, moves, expenses] = await Promise.all([
      datos.leerAjustes(), datos.listarProductos(), datos.listarVentas({ incluirAnuladas: true }),
      datos.listarMovimientos(), datos.listarGastos(),
    ]);
    S = { ...ajustes, products, sales, moves, expenses };
    // Un producto quitado (aquí o en otra pestaña) no puede quedarse en la canasta
    for (const id of Object.keys(ui.cart)) if (!products.some(p => p.id === id)) delete ui.cart[id];
  }
  function avisarError(e) {
    const conocido = e && e.name === 'ErrorDatos';
    if (!conocido) console.error(e);
    toast(esc(conocido ? e.message : 'No se pudo completar. Revisa tus datos e intenta de nuevo.'), null, null, 6000);
  }
  // Hace una escritura y refresca la copia. Devuelve { r } si se guardó; si falla avisa y devuelve null.
  async function guardar(escritura) {
    let r;
    try { r = await escritura(datos); }
    catch (e) {
      try { await recargar(); render(); } catch (e2) { /* se avisa el primer error */ }
      avisarError(e);
      return null;
    }
    try { await recargar(); } catch (e) { avisarError(e); }
    return { r };
  }
  // Un doble toque no registra dos veces lo mismo: mientras se guarda, el segundo intento se ignora.
  const enCurso = new Set();
  async function unaVez(clave, fn) {
    if (enCurso.has(clave)) return;
    enCurso.add(clave);
    try { await fn(); } finally { enCurso.delete(clave); }
  }
  // "Deshacer" del aviso: si ya no se puede (ej. no alcanza el stock), guardar() dice por qué.
  const deshacer = (escritura, despues = () => render()) => async () => { if (await guardar(escritura)) despues(); };

  const ui = {
    tab: 'inicio', range: '30', chartMetric: 'ventas', posCat: 'Todas', posBrand: 'Todas', posQuery: '', cart: {},
    invFilter: 'Todos', invQuery: '', invClosed: {}, editMode: false, selected: new Set(), calcMode: 'calc', chat: [],
  };

  // ---------- Utilidades ----------
  const fmt = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = v => 'S/ ' + fmt.format(v || 0);
  const money0 = v => 'S/ ' + Math.round(v || 0).toLocaleString('es-PE');
  const amt = s => `<span class="amt-v">${s}</span>`; // montos que se pueden ocultar
  const pct = v => (isFinite(v) ? (v * 100).toFixed(1) : '0.0') + '%';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const prod = id => S.products.find(p => p.id === id);
  const fullName = p => p.size && !p.name.includes(p.size) ? `${p.name} ${p.size}` : p.name;
  const DAY = 86400000;
  const dayStart = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const monthStart = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const MONTHS = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const timeStr = ts => new Date(ts).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  const dateStr = ts => new Date(ts).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
  const METHODS = {
    efectivo: { n: 'Efectivo', ic: 'cash', cls: '', badge: '<span class="pm" style="background:#067647">S/</span>' },
    yape: { n: 'Yape', ic: 'phone', cls: 'yape', badge: '<span class="pm" style="background:var(--yape)">Y</span>' },
    plin: { n: 'Plin', ic: 'phone', cls: 'plin', badge: '<span class="pm" style="background:var(--plin)">P</span>' },
    fiado: { n: 'Fiado', ic: 'book', cls: 'fiado', badge: '<span class="pm" style="background:var(--warn)">F</span>' },
  };
  const CAT_COLORS = ['#05603a', '#175cd3', '#b54708', '#c11574', '#6938ef', '#0e7090', '#475467', '#a15c07'];
  const az = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true });   // de la A a la Z
  const cats = () => [...new Set(S.products.map(p => p.cat))].sort(az);
  const catColor = c => CAT_COLORS[Math.abs([...c].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7)) % CAT_COLORS.length];

  function pimg(p, cls = '') {
    if (p.img) return `<div class="pimg ${cls}"><img src="${esc(p.img)}" alt="" loading="lazy"></div>`;
    const ini = p.name.split(/\s+/).filter(w => /^[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
    const c = catColor(p.cat || 'Otros');
    return `<div class="pimg ini ${cls}" style="background:${c}1a;color:${c}">${esc(ini)}</div>`;
  }

  function salesBetween(a, b) { return S.sales.filter(s => !s.voided && s.ts >= a && s.ts < b); }
  function summarize(list) {
    let total = 0, cost = 0;
    for (const s of list) for (const it of s.items) { total += it.qty * it.price; cost += it.qty * it.cost; }
    return { total, cost, profit: total - cost, count: list.length, avg: list.length ? total / list.length : 0 };
  }
  function expensesBetween(a, b) { return S.expenses.filter(e => e.ts >= a && e.ts < b).reduce((s, e) => s + e.amount, 0); }
  function productStats(list) {
    const m = {};
    S.products.forEach(p => { m[p.id] = { p, qty: 0, total: 0, profit: 0 }; });
    for (const s of list) for (const it of s.items) {
      const r = m[it.pid]; if (!r) continue;
      r.qty += it.qty; r.total += it.qty * it.price; r.profit += it.qty * (it.price - it.cost);
    }
    return Object.values(m);
  }
  const lowStock = () => S.products.filter(p => p.stock <= p.min).sort((a, b) => a.stock / (a.min || 1) - b.stock / (b.min || 1));
  const pendingFiado = () => S.sales.filter(s => !s.voided && s.method === 'fiado' && !s.paid);
  function rangeBounds() {
    const end = dayStart() + DAY;
    if (ui.range === 'mes') return [monthStart(), end, 'este mes'];
    const n = +ui.range; return [end - n * DAY, end, `últimos ${n} días`];
  }
  function delta(cur, prev) {
    if (!prev) return '';
    const d = (cur - prev) / prev;
    return `<span class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d * 100).toFixed(0)}%</span>`;
  }

  // ---------- Navegación ----------
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));
  function go(tab) {
    if (!S) return;
    if (ui.micAI) ui.micAI.cancelar();
    ui.tab = tab; ui.editMode = false; ui.selected.clear();
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    render(); view.scrollTop = 0; view.focus({ preventScroll: true });
  }
  function render() {
    $('#shopName').textContent = S.shopName;
    document.body.classList.toggle('hide-amt', !!S.hideAmounts);
    ({ inicio: renderHome, inventario: renderInventory, vender: renderPOS, calcular: renderCalc, ia: renderAI })[ui.tab]();
  }

  // ---------- Aviso con deshacer ----------
  let toastTimer;
  // extra: { label, fn } para una segunda acción (ej. "WhatsApp" después de vender)
  function toast(msg, undo, extra, ms) {
    const t = $('#toast');
    t.innerHTML = `<span>${msg}</span>${extra ? `<button data-extra>${esc(extra.label)}</button>` : ''}${undo ? '<button data-undo>Deshacer</button>' : ''}`;
    t.hidden = false;
    if (undo) t.querySelector('[data-undo]').onclick = () => { undo(); t.hidden = true; };
    if (extra) t.querySelector('[data-extra]').onclick = () => { t.hidden = true; extra.fn(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms || (undo || extra ? 6000 : 2600));
  }

  // ---------- WhatsApp (enlaces wa.me: no pasa por ningún servidor de Caserito) ----------
  function abrirWhatsApp(texto) {
    const url = 'https://wa.me/?text=' + encodeURIComponent(texto);
    // En el APK, Android abre WhatsApp con el enlace; en la web, en otra pestaña
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) location.href = url;
    else window.open(url, '_blank', 'noopener');
  }
  function textoNotaVenta(s) {
    const f = new Date(s.ts);
    const lineas = s.items.map(it => { const p = prod(it.pid) || { name: 'Producto' }; return `${it.qty} × ${fullName(p)}  ${money(it.qty * it.price)}`; });
    return [`*${S.shopName}*`, `Nota de venta · ${f.toLocaleDateString('es-PE')} ${timeStr(s.ts)}`, '', ...lineas, '', `*Total: ${money(s.total)}*`,
      s.method === 'fiado' ? `Fiado a ${s.customer}` : `Pagó con ${METHODS[s.method].n}`, '', '¡Gracias, caserito!',
      '_No es boleta ni factura electrónica._'].join('\n');
  }

  // ---------- Hoja inferior ----------
  // alCerrarHoja: lo que hay que apagar al salir de una hoja (ej. la cámara del escáner)
  let alCerrarHoja = null;
  function soltarHoja() { if (alCerrarHoja) { const f = alCerrarHoja; alCerrarHoja = null; f(); } }
  function sheet(title, html, onMount) {
    soltarHoja();
    $('#sheetTitle').textContent = title;
    $('#sheetBody').innerHTML = html;
    $('#sheetWrap').hidden = false;
    $('#sheetBody').scrollTop = 0;
    if (onMount) onMount($('#sheetBody'));
    const f = $('#sheetBody').querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 50);
  }
  function closeSheet() { soltarHoja(); $('#sheetWrap').hidden = true; }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  // ---------- Acciones ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]'); if (!el || !S) return;
    const fn = ACTIONS[el.dataset.action]; if (fn) fn(el.dataset.v, el, e);
  });
  const ACTIONS = {
    'close-sheet': closeSheet,
    help: openHelp,
    settings: openSettings,
    mode: async v => { if (await guardar(d => d.guardarAjustes({ mode: v }))) render(); },
    eye: async () => { if (await guardar(d => d.guardarAjustes({ hideAmounts: !S.hideAmounts }))) render(); },
    range: v => { ui.range = v; renderHome(); },
    metric: v => { ui.chartMetric = v; renderHome(); },
    goto: v => go(v),
    'new-expense': openExpense,
    restock: v => openMove(v || null, 'in'),
    fiados: openFiados,
    'pay-fiado': v => unaVez('cobro:' + v, async () => {
      const s = S.sales.find(x => x.id === v); if (!s) return;
      const repintar = () => { openFiados(); render(); };
      if (s.paid || s.voided) return repintar();          // ya cobrada o anulada en otra pestaña
      if (!await guardar(d => d.cobrarFiado(v))) return openFiados();
      repintar();
      toast(`Cobrado ${money(s.total)} a ${esc(s.customer || 'cliente')}`, deshacer(d => d.deshacerCobro(v), repintar));
    }),
    'low-stock': () => { ui.invFilter = 'Por acabarse'; go('inventario'); },
    'void-sale': v => voidSale(v),
    scan: v => openScanner(v || 'vender'),
    'aviso-pagos': () => openAvisoPagos(),
    pagos: () => openPagos(),
    cuadre: v => openCuadre(+v || 0),
    'wa-sale': v => { const s = S.sales.find(x => x.id === v); if (s) abrirWhatsApp(textoNotaVenta(s)); },
    'wa-fiado': v => openRecordarDeuda(v),
    'sale-detail': v => openSaleDetail(v),
    // Vender
    'pos-cat': v => { ui.posCat = v; ui.posBrand = 'Todas'; renderPOS(); },
    'pos-brand': v => { ui.posBrand = v; renderPOS(); },
    add: v => addToCart(v),
    'open-cart': openCart,
    'cart-inc': v => { addToCart(v, true); openCart(); },
    'cart-dec': v => { ui.cart[v]--; if (ui.cart[v] <= 0) delete ui.cart[v]; renderPOS(); Object.keys(ui.cart).length ? openCart() : closeSheet(); },
    'cart-clear': () => { ui.cart = {}; closeSheet(); renderPOS(); },
    checkout: () => openCheckout(),
    voice: openVoice,
    // Inventario
    'inv-filter': v => { ui.invFilter = v; renderInventory(); },
    'toggle-group': v => { ui.invClosed[v] = !ui.invClosed[v]; renderInventory(); },
    product: v => {
      if (ui.editMode) { ui.selected.has(v) ? ui.selected.delete(v) : ui.selected.add(v); renderInventory(); return; }
      openProduct(v);
    },
    'edit-mode': () => { ui.editMode = !ui.editMode; ui.selected.clear(); renderInventory(); },
    'select-group': v => {
      const ids = S.products.filter(p => p.cat === v).map(p => p.id);
      const all = ids.every(id => ui.selected.has(id));
      ids.forEach(id => all ? ui.selected.delete(id) : ui.selected.add(id)); renderInventory();
    },
    'remove-selected': removeSelected,
    'move-in': v => openMove(v, 'in'),
    'move-out': v => openMove(v, 'out'),
    'edit-product': v => openProductForm(v),
    'add-menu': openAddMenu,
    'new-product': () => openProductForm(null),
    catalog: v => openCatalog(v),
    categories: openCategories,
    // Calcular
    'calc-precio': v => { ui.calcPrecio = v; renderCalc(); },
    'calc-mode': v => { ui.calcMode = v; renderCalc(); },
    // Asistente
    ask: v => askAI(v, true),
    'ia-web': () => { ui.iaWeb = !ui.iaWeb; const b = $('#aiWeb'); b.classList.toggle('on', ui.iaWeb); b.setAttribute('aria-pressed', String(ui.iaWeb)); $('#aiQ').placeholder = ui.iaWeb ? '¿Qué busco en internet?' : 'Pregunta algo de tu bodega'; $('#aiQ').focus(); },
  };

  // =====================================================================
  // INICIO
  // =====================================================================
  function homeHeader() {
    const h = new Date().getHours();
    const saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
    return `<div class="top-ext">
      <div class="greet"><div><b>${saludo}${S.ownerName ? ', ' + esc(S.ownerName) : ''}</b><div class="small" style="opacity:.8">${new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}</div></div></div>
      <div class="seg on-dark" role="tablist" aria-label="Tipo de vista">
        <button role="tab" aria-selected="${S.mode !== 'completo'}" class="${S.mode !== 'completo' ? 'on' : ''}" data-action="mode" data-v="simple">Resumen</button>
        <button role="tab" aria-selected="${S.mode === 'completo'}" class="${S.mode === 'completo' ? 'on' : ''}" data-action="mode" data-v="completo">Reportes</button>
      </div></div>`;
  }
  function renderHome() {
    view.innerHTML = homeHeader() + '<div class="pull" id="homeBody"></div>';
    if (S.mode === 'completo') renderAdvanced($('#homeBody')); else renderSimple($('#homeBody'));
  }

  function renderSimple(el) {
    const today = summarize(salesBetween(dayStart(), dayStart() + DAY));
    const yday = summarize(salesBetween(dayStart() - DAY, Date.now() - DAY));
    const d30 = summarize(salesBetween(dayStart() - 29 * DAY, dayStart() + DAY));
    const g30 = expensesBetween(dayStart() - 29 * DAY, dayStart() + DAY);
    const low = lowStock();
    const fiadoL = pendingFiado();
    const fiado = fiadoL.reduce((s, x) => s + x.total, 0);
    const tip = insights()[0];
    el.innerHTML = `
      <section class="balance" aria-label="Ventas de hoy">
        <div class="lbl">Ventas de hoy</div>
        <div class="amt num">${amt(money(today.total))}<button class="eye" data-action="eye" aria-label="${S.hideAmounts ? 'Mostrar montos' : 'Ocultar montos'}">${ic(S.hideAmounts ? 'eyeoff' : 'eye', 'sm')}</button></div>
        <div class="sub">${today.count} ventas${yday.total ? ' · ' + delta(today.total, yday.total) + ' vs. ayer a esta hora' : ''}</div>
        <div class="split">
          <div><span>Ganancia de hoy</span><b class="num">${amt(money(today.profit))}</b></div>
          <div><span>Ganancia neta 30 días</span><b class="num">${amt(money0(d30.profit - g30))}</b></div>
        </div>
      </section>
      <div class="quick">
        <button data-action="goto" data-v="vender"><span class="qi">${ic('cart')}</span>Vender</button>
        <button data-action="restock"><span class="qi">${ic('in')}</span>Llegó mercadería</button>
        <button data-action="new-expense"><span class="qi">${ic('receipt')}</span>Anotar gasto</button>
        <button data-action="fiados"><span class="qi">${ic('book')}</span>Fiados</button>
      </div>
      ${low.length ? `<button class="alert-row" data-action="low-stock"><span class="ai bad">${ic('alert', 'sm')}</span><span class="t"><b>${low.length} productos por acabarse</b><span>${esc(low.slice(0, 2).map(fullName).join(', '))}${low.length > 2 ? '…' : ''}</span></span>${ic('chev', 'sm')}</button>` : ''}
      ${window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Pagos ? `<button class="alert-row" data-action="cuadre"><span class="ai brand">${ic('phone', 'sm')}</span><span class="t"><b>Cuadre de Yape y Plin</b><span>Compara tus ventas con los pagos que llegaron</span></span>${ic('chev', 'sm')}</button>` : ''}
      ${fiadoL.length ? `<button class="alert-row" data-action="fiados"><span class="ai warn">${ic('book', 'sm')}</span><span class="t"><b>Te deben ${amt(money(fiado))}</b><span>${new Set(fiadoL.map(s => s.customer)).size} vecinos con fiado pendiente</span></span>${ic('chev', 'sm')}</button>` : ''}
      ${tip ? `<button class="alert-row" data-action="goto" data-v="ia"><img src="icon.svg" alt="" width="36" height="36"><span class="t"><b>Consejo del día</b><span>${tip.replace(/<[^>]+>/g, '')}</span></span>${ic('chev', 'sm')}</button>` : ''}
      <div class="sec-title"><h3>Movimientos</h3><button class="link" data-action="mode" data-v="completo">Ver reportes ${ic('chev', 'xs')}</button></div>
      <div class="card flush">${movementsList(8)}</div>`;
  }

  // Ventas y gastos agrupados por día (Hoy, Ayer, fecha)
  function movementsList(n, list) {
    const items = list || [
      ...S.sales.filter(s => !s.voided).map(s => ({ ts: s.ts, html: saleRow(s) })),
      ...S.expenses.map(g => ({ ts: g.ts, html: expenseRow(g) })),
    ];
    items.sort((a, b) => b.ts - a.ts);
    let out = '', last = '';
    for (const it of items.slice(0, n)) {
      const d0 = dayStart(new Date(it.ts));
      const lbl = d0 === dayStart() ? 'Hoy' : d0 === dayStart() - DAY ? 'Ayer' : new Date(it.ts).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'short' });
      if (lbl !== last) { out += `<div class="day-h">${lbl}</div>`; last = lbl; }
      out += it.html;
    }
    return out || `<div class="empty">${ic('receipt')}<br>Aún no hay movimientos</div>`;
  }
  function saleRow(s) {
    const n = s.items.reduce((a, it) => a + it.qty, 0);
    const first = prod(s.items[0].pid);
    const m = METHODS[s.method];
    return `<button class="li" data-action="sale-detail" data-v="${s.id}">
      <span class="circ ${m.cls}">${ic(m.ic, 'sm')}</span>
      <div class="main"><div class="name">${esc(first ? fullName(first) : 'Producto')}${s.items.length > 1 ? ` y ${s.items.length - 1} más` : ''}</div>
      <div class="meta">${timeStr(s.ts)} · ${n} und · ${m.n}${s.customer ? ' · ' + esc(s.customer) : ''}</div></div>
      <div class="end num up">${amt('+' + money(s.total))}</div></button>`;
  }
  function expenseRow(g) {
    return `<div class="li"><span class="circ out">${ic('receipt', 'sm')}</span>
      <div class="main"><div class="name">${esc(g.concept)}</div><div class="meta">${timeStr(g.ts)} · Gasto</div></div>
      <div class="end num down">${amt('−' + money(g.amount))}</div></div>`;
  }

  function renderAdvanced(el) {
    const [a, b, label] = rangeBounds();
    const len = b - a;
    const cur = salesBetween(a, b), prev = salesBetween(a - len, a);
    const sc = summarize(cur), sp = summarize(prev);
    const gastos = expensesBetween(a, b);
    const stats = productStats(cur);
    const top = [...stats].sort((x, y) => y.total - x.total).slice(0, 5);
    const bottom = [...stats].sort((x, y) => x.total - y.total).slice(0, 5);
    const invCost = S.products.reduce((s, p) => s + p.stock * p.cost, 0);
    const invPrice = S.products.reduce((s, p) => s + p.stock * p.price, 0);
    const byMethod = {};
    cur.forEach(s => { byMethod[s.method] = (byMethod[s.method] || 0) + s.total; });
    const byCat = {};
    cur.forEach(s => s.items.forEach(it => { const p = prod(it.pid); const c = p ? p.cat : 'Otros'; byCat[c] = (byCat[c] || 0) + it.qty * it.price; }));
    const moves = S.moves.filter(m => m.ts >= a && m.ts < b);
    const ins = moves.filter(m => m.type === 'in').reduce((s, m) => s + m.qty, 0);
    const outs = moves.filter(m => m.type === 'out').reduce((s, m) => s + m.qty, 0);
    const unitsSold = cur.reduce((s, x) => s + x.items.reduce((q, it) => q + it.qty, 0), 0);
    const days = Math.round(len / DAY);
    const series = [];
    for (let i = 0; i < days; i++) {
      const d0 = a + i * DAY; const sm = summarize(salesBetween(d0, d0 + DAY));
      series.push({ label: dateStr(d0), v: ui.chartMetric === 'ventas' ? sm.total : sm.profit });
    }
    const hours = Array.from({ length: 24 }, (_, h) => ({ label: h + 'h', v: 0 }));
    cur.forEach(s => { hours[new Date(s.ts).getHours()].v += s.total; });
    const hoursTrim = hours.slice(6, 23);
    const peak = hoursTrim.reduce((m, x) => x.v > m.v ? x : m, hoursTrim[0]);
    const prow = x => ({ label: fullName(x.p), img: x.p.img, v: x.total, right: x.qty ? `${money0(x.total)} · ${x.qty} und` : 'Sin ventas' });

    if (!S.sales.some(s => !s.voided) && !S.expenses.length && !S.moves.length) {
      el.innerHTML = `<div class="card"><div class="empty"><span class="circ">${ic('cart')}</span>Todavía no hay ventas. Cuando vendas, aquí verás cuánto ganas y qué se vende más.<br>
        <button class="btn" data-action="goto" data-v="vender" style="margin-top:12px">Vender</button></div></div>`;
      return;
    }
    el.innerHTML = `
      <div class="card" style="padding:12px 12px 2px">
        <div class="chips" role="group" aria-label="Periodo" style="padding-bottom:10px">
          ${[['7', '7 días'], ['30', '30 días'], ['mes', 'Este mes']].map(([v, t]) => `<button class="chip ${ui.range === v ? 'on' : ''}" data-action="range" data-v="${v}">${t}</button>`).join('')}
        </div>
      </div>
      <div class="kpis">
        ${kpi('Ventas', money0(sc.total), delta(sc.total, sp.total) + ' vs. antes')}
        ${kpi('Ganancia de productos', money0(sc.profit), 'De cada venta: ' + pct(sc.profit / (sc.total || 1)))}
        ${kpi('Gastos', money0(gastos), 'Alquiler, luz y otros')}
        ${kpi('Ganancia neta', money0(sc.profit - gastos), sc.profit - gastos >= 0 ? '<span class="up">En positivo</span>' : '<span class="down">En pérdida</span>')}
        ${kpi('Número de ventas', sc.count, delta(sc.count, sp.count))}
        ${kpi('Venta promedio', money(sc.avg), unitsSold + ' unidades vendidas')}
      </div>
      <div class="card">
        <div class="row between"><h3 style="margin:0">${ui.chartMetric === 'ventas' ? 'Ventas' : 'Ganancia'} por día</h3>
          <div class="seg" style="width:170px"><button class="${ui.chartMetric === 'ventas' ? 'on' : ''}" data-action="metric" data-v="ventas">Ventas</button><button class="${ui.chartMetric === 'ganancia' ? 'on' : ''}" data-action="metric" data-v="ganancia">Ganancia</button></div>
        </div>
        <div class="muted small" style="margin-top:6px">${label} · toca una barra para ver el monto</div>
        ${barChart(series, { h: 170 })}
        <details class="tbl"><summary>Ver como tabla</summary>
          <table><thead><tr><th>Día</th><th class="r">${ui.chartMetric === 'ventas' ? 'Ventas' : 'Ganancia'}</th></tr></thead>
          <tbody>${series.map(s => `<tr><td>${s.label}</td><td class="r num">${money(s.v)}</td></tr>`).join('')}</tbody></table>
        </details>
      </div>
      <div class="card"><h3>Lo que más se vende</h3>${hbars(top.map(prow))}</div>
      <div class="card"><h3>Lo que menos se vende</h3>${hbars(bottom.map(prow), true, top[0] ? top[0].total : 1)}
        <p class="muted small">Ponlos más a la vista o compra menos cantidad la próxima vez.</p></div>
      <div class="card"><h3>Ventas por categoría</h3>${hbars(Object.entries(byCat).sort((x, y) => y[1] - x[1]).map(([c, v]) => ({ label: c, v, right: `${money0(v)} · ${pct(v / (sc.total || 1))}` })))}</div>
      <div class="card"><h3>Horas de más venta</h3>
        <div class="muted small">La hora pico es a las <b>${peak.label}</b>. Ten todo surtido antes.</div>
        ${barChart(hoursTrim, { h: 130, every: 2 })}</div>
      <div class="card"><h3>Cómo te pagan</h3>${hbars(Object.keys(METHODS).map(k => ({ label: METHODS[k].n, v: byMethod[k] || 0, right: `${money0(byMethod[k] || 0)} · ${pct((byMethod[k] || 0) / (sc.total || 1))}` })))}</div>
      <div class="card">
        <h3>Inventario en el periodo</h3>
        <div class="grid3">
          <div><div class="muted small">Entró</div><b class="num up">+${ins} und</b></div>
          <div><div class="muted small">Se vendió</div><b class="num">−${unitsSold} und</b></div>
          <div><div class="muted small">Merma y otros</div><b class="num down">−${outs} und</b></div>
        </div>
        <div class="spacer"></div>
        <div class="grid2">
          <div><div class="muted small">Valor al costo</div><b class="num">${money0(invCost)}</b></div>
          <div><div class="muted small">Valor a precio de venta</div><b class="num">${money0(invPrice)}</b></div>
        </div>
        <div class="sec-title" style="margin-top:16px"><h3>Entradas y salidas</h3><button class="link" data-action="goto" data-v="inventario">Inventario ${ic('chev', 'xs')}</button></div>
        <div class="list">${[...S.moves].sort((x, y) => y.ts - x.ts).slice(0, 6).map(moveRow).join('')}</div>
      </div>`;
    bindCharts(el);
  }
  function kpi(l, v, d) { return `<div class="kpi"><div class="k-l">${l}</div><div class="k-v num">${amt(v)}</div><div class="k-d">${d}</div></div>`; }
  function moveRow(m) {
    const p = prod(m.pid); if (!p) return '';
    const isIn = m.type === 'in';
    return `<div class="li">${pimg(p)}<div class="main"><div class="name">${esc(fullName(p))}</div>
      <div class="meta">${dateStr(m.ts)} · ${esc(m.note || (isIn ? 'Entrada' : 'Salida'))}</div></div>
      <div class="end"><span class="badge ${isIn ? 'good' : 'bad'}">${isIn ? '+' : '−'}${m.qty}</span></div></div>`;
  }

  // ---------- Gráficos ----------
  function barChart(data, { h = 160, every } = {}) {
    const W = 360, padL = 34, padB = 20, padT = 8;
    const nice = niceMax(Math.max(1, ...data.map(d => d.v)));
    const n = data.length, bw = (W - padL) / n, gap = Math.min(2, bw * 0.25);
    const step = every || Math.ceil(n / 6);
    let s = `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="Gráfico de barras">`;
    for (let i = 0; i <= 3; i++) {
      const y = padT + (h - padT - padB) * (1 - i / 3);
      s += `<line class="grid-line" x1="${padL}" x2="${W}" y1="${y}" y2="${y}"/><text class="axis-t" x="${padL - 4}" y="${y + 3}" text-anchor="end">${shortNum(nice * i / 3)}</text>`;
    }
    data.forEach((d, i) => {
      const x = padL + i * bw + gap / 2, w = Math.max(1, bw - gap);
      const bh = (h - padT - padB) * (Math.max(0, d.v) / nice);
      const y = h - padB - bh, r = Math.min(4, w / 2, bh);
      s += bh > 0 ? `<path class="bar" d="M${x},${h - padB} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${h - padB} Z"/>` : '<g></g>';
      s += `<rect class="hit" x="${padL + i * bw}" y="${padT}" width="${bw}" height="${h - padT}" data-tip="${esc(d.label)}: ${esc(money(d.v))}"/>`;
      if (i % step === 0) s += `<text class="axis-t" x="${x + w / 2}" y="${h - 5}" text-anchor="middle">${esc(d.label)}</text>`;
    });
    return s + '</svg>';
  }
  function niceMax(v) { const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / p * 2) / 2 * p; }
  function shortNum(v) { return v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k' : Math.round(v); }
  function hbars(rows, low, maxOverride) {
    const max = maxOverride || Math.max(1, ...rows.map(r => r.v));
    return rows.map(r => `<div class="hbar ${low ? 'low' : ''}"><div class="hb-top"><span class="nm">${r.img ? `<img src="${esc(r.img)}" alt="">` : ''}${esc(r.label)}</span><span class="num muted">${r.right}</span></div>
      <div class="hb-track"><div class="hb-fill" style="width:${Math.max(r.v > 0 ? 2 : 0, r.v / max * 100)}%"></div></div></div>`).join('');
  }
  function bindCharts(el) {
    const tip = $('#tip'), phone = $('.phone');
    el.querySelectorAll('.chart').forEach(svg => {
      const hits = [...svg.querySelectorAll('.hit')];
      const show = e => {
        const t = e.target.closest('.hit'); if (!t) { tip.hidden = true; return; }
        svg.querySelectorAll('.bar').forEach(b => b.classList.add('dim'));
        const bar = t.previousElementSibling; if (bar && bar.classList.contains('bar')) bar.classList.remove('dim');
        const r = t.getBoundingClientRect(), pr = phone.getBoundingClientRect();
        tip.textContent = t.dataset.tip; tip.hidden = false;
        tip.style.left = Math.min(pr.width - 70, Math.max(70, r.left - pr.left + r.width / 2)) + 'px';
        tip.style.top = (svg.getBoundingClientRect().top - pr.top + 10) + 'px';
      };
      const hide = () => { tip.hidden = true; svg.querySelectorAll('.bar').forEach(b => b.classList.remove('dim')); };
      svg.addEventListener('pointermove', show); svg.addEventListener('pointerdown', show); svg.addEventListener('pointerleave', hide);
      void hits;
    });
  }
  view.addEventListener('scroll', () => { $('#tip').hidden = true; }, { passive: true });

  // ---------- Detalle / anular venta ----------
  function openSaleDetail(id) {
    const s = S.sales.find(x => x.id === id); if (!s) return;
    const m = METHODS[s.method];
    sheet(`Venta de las ${timeStr(s.ts)}`, `
      <div class="muted">${new Date(s.ts).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <div class="list">${s.items.map(it => { const p = prod(it.pid) || { name: 'Producto eliminado', cat: 'Otros' };
        return `<div class="li">${pimg(p)}<div class="main"><div class="name">${esc(fullName(p))}</div><div class="meta">${it.qty} × ${money(it.price)}</div></div><div class="end num">${money(it.qty * it.price)}</div></div>`; }).join('')}</div>
      <div class="result-box"><div class="rb-row"><span>Total</span><b class="num">${money(s.total)}</b></div>
      <div class="rb-row"><span>Ganancia</span><b class="num up">${money(s.items.reduce((a, it) => a + it.qty * (it.price - it.cost), 0))}</b></div>
      <div class="rb-row"><span>Pago</span><b>${m.n}${s.customer ? ' · ' + esc(s.customer) : ''}</b></div></div>
      <div class="spacer"></div>
      ${s.voided ? '' : `<button class="btn light block" data-action="wa-sale" data-v="${s.id}" style="margin-bottom:10px">${ic('send', 'sm')} Enviar nota por WhatsApp</button>`}
      <button class="btn danger block" data-action="void-sale" data-v="${s.id}">${ic('trash', 'sm')} Anular venta (devuelve el stock)</button>`);
  }
  function voidSale(id) {
    if (!confirm('¿Anular esta venta? Los productos regresarán al inventario.')) return;
    unaVez('anular:' + id, async () => {
      const s = S.sales.find(x => x.id === id); if (!s || s.voided) return;
      if (!await guardar(d => d.anularVenta(id))) return;
      closeSheet(); render();
      toast('Venta anulada', deshacer(d => d.restaurarVenta(id)));
    });
  }

  // ---------- Fiados ----------
  function openFiados() {
    const list = pendingFiado().sort((a, b) => a.ts - b.ts);
    const byC = {};
    list.forEach(s => { const c = s.customer || 'Sin nombre'; (byC[c] = byC[c] || []).push(s); });
    sheet('Cuaderno de fiados', list.length ? Object.entries(byC).map(([c, arr]) => `
      <div class="card">
        <div class="row between"><b>${esc(c)}</b><b class="num">${money(arr.reduce((a, s) => a + s.total, 0))}</b></div>
        <button class="btn sm light block" data-action="wa-fiado" data-v="${esc(c)}" style="margin:8px 0 4px">${ic('send', 'xs')} Recordar deuda por WhatsApp</button>
        ${arr.map(s => `<div class="li"><div class="main"><div class="meta">${dateStr(s.ts)} · ${timeStr(s.ts)}</div><div class="name num">${money(s.total)}</div></div><button class="btn sm ghost" data-action="pay-fiado" data-v="${s.id}">${ic('check', 'xs')} Ya pagó</button></div>`).join('')}
      </div>`).join('') : `<div class="empty"><span class="circ in">${ic('check')}</span>Nadie te debe nada</div>`);
  }

  // Mensaje amable para recordar un fiado; el bodeguero lo puede cambiar antes de mandarlo
  function openRecordarDeuda(cliente) {
    const arr = pendingFiado().filter(s => (s.customer || 'Sin nombre') === cliente).sort((a, b) => a.ts - b.ts);
    if (!arr.length) return;
    const total = arr.reduce((a, s) => a + s.total, 0);
    const detalle = arr.map(s => `• ${new Date(s.ts).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })}: ${money(s.total)}`).join('\n');
    const texto = `Hola, ${cliente}. Te saluda ${S.shopName}. Te escribo para recordarte que tienes ${money(total)} pendiente en el cuaderno:\n${detalle}\n\nCuando puedas, pasa nomás (también por Yape o Plin). ¡Gracias, caserito!`;
    sheet('Recordar deuda', `
      <div class="muted" style="margin-bottom:8px">Revisa el mensaje y cámbialo si quieres. Luego elige a ${esc(cliente)} en WhatsApp.</div>
      <textarea id="waTxt" class="input" rows="9" aria-label="Mensaje" style="height:auto;line-height:1.4;padding:10px 12px">${esc(texto)}</textarea>
      <div class="spacer"></div>
      <button id="waGo" class="btn block">${ic('send', 'sm')} Abrir WhatsApp</button>`, () => {
      $('#waGo').onclick = () => { const t = $('#waTxt').value.trim(); if (t) { abrirWhatsApp(t); closeSheet(); } };
    });
  }

  // ---------- Gastos ----------
  function openExpense() {
    sheet('Anotar gasto', `
      <form id="fExp">
        <div class="chips">${['Alquiler', 'Luz', 'Agua', 'Bolsas', 'Transporte', 'Otro'].map(c => `<button type="button" class="chip" data-c="${c}">${c}</button>`).join('')}</div>
        <div class="field"><label for="eC">¿En qué gastaste?</label><input id="eC" class="input" required placeholder="Ej. Luz del mes"></div>
        <div class="field"><label for="eA">Monto (S/)</label><input id="eA" class="input" type="number" inputmode="decimal" step="0.1" min="0.1" required placeholder="0.00"></div>
        <button class="btn block">Guardar gasto</button>
      </form>`, body => {
      body.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { $('#eC').value = b.dataset.c; $('#eA').focus(); });
      $('#fExp').onsubmit = e => {
        e.preventDefault();
        unaVez('gasto', async () => {
          const ok = await guardar(d => d.registrarGasto({ concept: $('#eC').value.trim(), amount: +$('#eA').value }));
          if (!ok) return;
          const g = ok.r;
          closeSheet(); render();
          toast(`Gasto de ${money(g.amount)} anotado`, deshacer(d => d.anularGasto(g.id)));
        });
      };
    });
  }

  // =====================================================================
  // VENDER
  // =====================================================================
  function renderPOS() {
    const q = ui.posQuery.toLowerCase();
    const allCats = cats();
    let list = S.products.filter(p => fullName(p).toLowerCase().includes(q) || (p.brand || '').toLowerCase().includes(q));
    if (ui.posCat !== 'Todas') list = list.filter(p => p.cat === ui.posCat);
    const brands = [...new Set(list.filter(p => p.brand).map(p => p.brand))].sort(az);
    if (ui.posBrand !== 'Todas') list = list.filter(p => p.brand === ui.posBrand);
    const count = Object.values(ui.cart).reduce((a, b) => a + b, 0);
    const card = p => {
      const inCart = ui.cart[p.id] || 0;
      return `<button class="prod ${p.stock <= p.min ? 'low' : ''} ${p.stock <= 0 ? 'out' : ''} ${inCart ? 'in-cart' : ''}" data-action="add" data-v="${p.id}" aria-label="${esc(fullName(p))}, ${money(p.price)}">
        ${inCart ? `<span class="qty">${inCart}</span>` : ''}
        <span class="ph">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : pimg(p)}</span>
        <span class="pn">${esc(p.name)}</span>${p.size ? `<span class="psz">${esc(p.size)}</span>` : ''}
        <span class="pp num">${money(p.price)}</span><span class="ps">${p.stock <= 0 ? 'Agotado' : `Quedan ${p.stock}`}</span></button>`;
    };
    // Agrupado por categoría (y por marca dentro de Gaseosas)
    let grid = '';
    for (const c of allCats) {
      const inCat = list.filter(p => p.cat === c); if (!inCat.length) continue;
      if (ui.posCat === 'Todas') grid += `<div class="subgroup-h" style="font-size:13px;padding-top:16px">${esc(c)}</div>`;
      // En "Todas", cada categoría va de la A a la Z; dentro de una categoría se separa por marca
      const porNombre = (x, y) => az(x.name, y.name) || x.price - y.price;
      const bs = ui.posCat === 'Todas' ? [null] : [...new Set(inCat.map(p => p.brand || ''))].sort(az);
      for (const b of bs) {
        const g = inCat.filter(p => b === null || (p.brand || '') === b).sort(porNombre);
        if (b && ui.posBrand === 'Todas') grid += `<div class="subgroup-h">${esc(b)}</div>`;
        grid += `<div class="pos-grid" style="margin-top:8px">${g.map(card).join('')}</div>`;
      }
    }
    view.innerHTML = `
      <h1>Vender</h1>
      <div class="muted" style="margin-bottom:12px">Toca un producto para sumarlo a la canasta, o díctala.</div>
      <button class="btn ghost block voz-btn" data-action="voice">${ic('mic')} Dictar venta</button>
      <div class="row" style="gap:8px;align-items:stretch"><div class="search" style="flex:1;margin:0">${ic('search', 'sm')}<input id="posQ" class="input" placeholder="Buscar producto o marca" value="${esc(ui.posQuery)}" aria-label="Buscar producto"></div>
        <button class="btn light scan-btn" data-action="scan" data-v="vender" aria-label="Escanear código de barras">${ic('scan', 'sm')}</button></div>
      <div class="chips">${['Todas', ...allCats].map(c => `<button class="chip ${ui.posCat === c ? 'on' : ''}" data-action="pos-cat" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      ${ui.posCat === 'Gaseosas' && brands.length > 1 ? `<div class="chips">${['Todas', ...brands].map(b => `<button class="chip ${ui.posBrand === b ? 'on' : ''}" data-action="pos-brand" data-v="${esc(b)}">${b === 'Todas' ? 'Todas las marcas' : esc(b)}</button>`).join('')}</div>` : ''}
      ${grid || `<div class="empty"><span class="circ">${ic('search')}</span>${S.products.length ? 'No encontramos ese producto.' : 'Todavía no tienes productos. Agrega el primero para vender.'}<br><button class="btn sm ghost" data-action="add-menu" style="margin-top:10px">${ic('plus', 'xs')} Agregar producto</button></div>`}
      <div class="pos-pad"></div>
      ${count ? `<div class="cartbar"><div><div class="small" style="opacity:.75">${count} producto${count > 1 ? 's' : ''}</div><b class="num">${money(cartTotal())}</b></div>
        <div class="row"><button class="btn sm light" data-action="open-cart">Ver</button><button class="btn go" data-action="checkout">Cobrar ${ic('chev', 'sm')}</button></div></div>` : ''}`;
    // La categoría y la marca elegidas quedan a la vista aunque estén al final de la fila
    view.querySelectorAll('.chips').forEach(f => { const on = f.querySelector('.on'); if (on) f.scrollLeft = on.offsetLeft - f.offsetLeft - (f.clientWidth - on.offsetWidth) / 2; });
    const inp = $('#posQ');
    inp.oninput = () => { ui.posQuery = inp.value; const pos = inp.selectionStart; renderPOS(); const n = $('#posQ'); n.focus(); n.setSelectionRange(pos, pos); };
  }
  function cartTotal() { return Object.entries(ui.cart).reduce((s, [id, q]) => s + q * (prod(id) ? prod(id).price : 0), 0); }
  function addToCart(id, silent) {
    const p = prod(id); if (!p) return;
    const q = (ui.cart[id] || 0) + 1;
    if (q > p.stock) { toast(`Solo quedan ${p.stock} de ${esc(fullName(p))}`); return; }
    ui.cart[id] = q;
    if (navigator.vibrate) navigator.vibrate(15);
    if (!silent) renderPOS();
  }
  function openCart() {
    renderPOS();
    sheet('Tu canasta', `<div class="list">${Object.entries(ui.cart).map(([id, q]) => { const p = prod(id);
      return `<div class="li">${pimg(p)}<div class="main"><div class="name">${esc(fullName(p))}</div><div class="meta num">${money(p.price)} c/u · ${money(p.price * q)}</div></div>
      <div class="qtyctl"><button data-action="cart-dec" data-v="${id}" aria-label="Quitar uno">${ic('minus', 'xs')}</button><span class="num">${q}</span><button data-action="cart-inc" data-v="${id}" aria-label="Agregar uno">${ic('plus', 'xs')}</button></div></div>`; }).join('')}</div>
      <div class="result-box"><div class="rb-row"><span>Total</span><span class="rb-big num">${money(cartTotal())}</span></div></div>
      <div class="spacer"></div>
      <div class="grid2"><button class="btn light" data-action="cart-clear">Vaciar</button><button class="btn" data-action="checkout">Cobrar</button></div>`);
  }
  // pre: { metodo, cliente } cuando la venta viene dictada por voz
  function openCheckout(pre = {}) {
    const total = cartTotal();
    let method = METHODS[pre.metodo] ? pre.metodo : 'efectivo';
    sheet('Cobrar', `
      <div class="total-box"><div class="muted">Total a cobrar</div><div class="amt num">${money(total)}</div></div>
      <div class="pay-methods" role="radiogroup" aria-label="Método de pago">
        ${Object.entries(METHODS).map(([k, m]) => `<button type="button" role="radio" class="pay" data-m="${k}">${m.badge} ${m.n}</button>`).join('')}
      </div>
      <div id="payExtra"></div>
      <button id="btnConfirm" class="btn block">Confirmar venta</button>`, body => {
      const extra = $('#payExtra');
      function paint() {
        body.querySelectorAll('.pay').forEach(b => { b.classList.toggle('on', b.dataset.m === method); b.setAttribute('aria-checked', b.dataset.m === method); });
        if (method === 'efectivo') {
          const bills = [...new Set([Math.ceil(total), Math.ceil(total / 10) * 10, 20, 50, 100, 200].filter(b => b >= total))].sort((a, b) => a - b).slice(0, 5);
          extra.innerHTML = `<div class="field"><label for="paid">¿Con cuánto paga?</label><input id="paid" class="input num" type="number" inputmode="decimal" step="0.1" placeholder="${total.toFixed(2)}"></div>
            <div class="bills">${bills.map(b => `<button type="button" class="chip" data-b="${b}">S/ ${b}</button>`).join('')}<button type="button" class="chip" data-b="${total}">Exacto</button></div>
            <div id="chg" class="change"><span>Vuelto</span><span class="num">S/ 0.00</span></div>`;
          const paid = $('#paid');
          const upd = () => { const v = +paid.value || total; const c = v - total; const box = $('#chg');
            box.classList.toggle('bad', c < -0.001); box.innerHTML = c < -0.001 ? `<span>Falta</span><span class="num">${money(-c)}</span>` : `<span>Vuelto</span><span class="num">${money(Math.max(0, c))}</span>`;
            $('#btnConfirm').disabled = c < -0.001; };
          paid.oninput = upd;
          extra.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { paid.value = (+b.dataset.b).toFixed(2); upd(); });
        } else if (method === 'fiado') {
          extra.innerHTML = `<div class="field"><label for="cust">¿Quién se lo lleva fiado?</label><input id="cust" class="input" placeholder="Nombre del vecino" list="custList"></div>
            <datalist id="custList">${[...new Set(S.sales.filter(s => s.customer && !s.voided).map(s => s.customer))].map(c => `<option value="${esc(c)}">`).join('')}</datalist>`;
          $('#btnConfirm').disabled = false;
        } else {
          extra.innerHTML = `<div class="alert-row" style="cursor:default"><span class="ai brand">${ic('phone', 'sm')}</span><span class="t"><b>Revisa tu ${METHODS[method].n}</b><span>Confirma que llegó ${money(total)} antes de terminar.</span></span></div>`;
          $('#btnConfirm').disabled = false;
        }
      }
      body.querySelectorAll('.pay').forEach(b => b.onclick = () => { method = b.dataset.m; paint(); });
      paint();
      if (method === 'fiado' && pre.cliente) $('#cust').value = pre.cliente;
      $('#btnConfirm').onclick = () => unaVez('venta', async () => {
        const customer = method === 'fiado' ? $('#cust').value.trim() : undefined;
        if (method === 'fiado' && !customer) { $('#cust').focus(); toast('Escribe el nombre para el cuaderno de fiados'); return; }
        const items = Object.entries(ui.cart).map(([pid, qty]) => ({ pid, qty }));
        if (!items.length) { closeSheet(); renderPOS(); return; }
        // Si otra pestaña cambió un precio, se vuelve a mostrar el total antes de registrar
        if (Math.round(cartTotal() * 100) !== Math.round(total * 100)) {
          renderPOS(); openCheckout({ metodo: method, cliente: customer });
          toast('Cambiaron los precios o los productos. Revisa el total y confirma.', null, null, 6000);
          return;
        }
        const ok = await guardar(d => d.registrarVenta({ items, method, customer }));
        if (!ok) return;
        const sale = ok.r;
        const pagado = method === 'efectivo' ? +$('#paid').value || sale.total : 0;
        ui.cart = {}; closeSheet(); render();
        openVentaLista(sale, Math.max(0, pagado - sale.total));
      });
    });
  }
  // Confirmación grande después de cobrar. "Listo" va abajo: un toque repetido nunca deshace la venta.
  function openVentaLista(sale, vuelto) {
    const lows = sale.items.map(it => prod(it.pid)).filter(p => p && p.stock <= p.min);
    const digital = sale.method === 'yape' || sale.method === 'plin';
    const pago = sale.method === 'fiado' ? `Fiado a <b>${esc(sale.customer)}</b>`
      : `${digital ? 'Anotado por ti como' : 'Pagó con'} <b>${METHODS[sale.method].n}</b>`;
    $('#toast').hidden = true;       // un aviso anterior no debe quedar encima con su "Deshacer"
    sheet('Venta registrada', `
      <div id="ventaLista" class="venta-ok">
        <span class="venta-check">${ic('check')}</span>
        <div class="venta-amt num">${money(sale.total)}</div>
        <div>${pago}</div>
        <div class="muted small">${timeStr(sale.ts)}</div>
        ${vuelto > 0.001 ? `<div class="change"><span>Vuelto</span><span class="num">${money(vuelto)}</span></div>` : ''}
        ${lows.length ? `<div class="muted small">${esc(fullName(lows[0]))} por acabarse</div>` : ''}
      </div>
      <div class="grid2"><button id="vkUndo" class="btn light">Deshacer</button><button id="vkWa" class="btn light">WhatsApp</button></div>
      <button id="vkListo" class="btn block venta-listo">Listo</button>`, () => {
      // Un doble toque en "Confirmar venta" no debe cerrar la confirmación sin verla
      const botones = ['#vkUndo', '#vkWa', '#vkListo'].map(q => $(q));
      botones.forEach(b => { b.disabled = true; });
      setTimeout(() => botones.forEach(b => { b.disabled = false; }), 400);
      $('#vkListo').onclick = closeSheet;
      $('#vkWa').onclick = () => abrirWhatsApp(textoNotaVenta(sale));
      // La hoja se cierra un momento después: un segundo toque no cae en los productos de atrás
      $('#vkUndo').onclick = () => { botones.forEach(b => { b.disabled = true; }); setTimeout(closeSheet, 350); deshacer(d => d.deshacerVenta(sale.id), () => { render(); toast('Venta deshecha'); })(); };
    });
  }

  // ---------- Venta por voz ----------
  // Solo escucha mientras el bodeguero lo pide. Reconocedor principal: Whisper small dentro del celular
  // (src/ui/whisper.js, el mismo de Orb). Mientras no se baje, se usa el dictado del navegador.
  // El texto lo interpreta src/ui/voz.js; el bodeguero revisa la canasta antes de cobrar.
  function openVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const W = window.CaseritoWhisper && window.CaseritoWhisper.soportado() ? window.CaseritoWhisper : null;
    const conWhisper = () => !!(W && W.descargado());
    const desde = Date.now() - 30 * 86400000;
    const populares = {};
    S.sales.filter(s => !s.voided && s.ts >= desde).forEach(s => s.items.forEach(i => { populares[i.pid] = (populares[i.pid] || 0) + i.qty; }));
    let rec = null, oyendo = false, res = null, ocupado = false;
    const hayMic = !!(W || SR);
    const notaPrivacidad = () => conWhisper()
      ? 'Tu voz se convierte en texto dentro del celular: no sale a internet ni se guarda. Solo escucha mientras el micrófono está rojo.'
      : 'Solo escucha mientras aprietas el botón. Por ahora el navegador usa su servicio de voz (en Android, el de Google). La app no guarda el audio.';

    sheet('Dictar venta', `
      <div class="voz">
        ${hayMic ? `<button id="vzMic" class="mic" aria-label="Apretar para hablar">${ic('mic')}</button>
        <div id="vzEstado" class="muted">Aprieta el micrófono y di la venta.</div>`
        : `<div class="muted">Este navegador no reconoce la voz. Escribe la venta como la dirías.</div>`}
        <div class="voz-ej">Por ejemplo: <b>“dos Inca Kola de litro y un sol de pan, Yape”</b></div>
        <div id="vzTexto" class="voz-texto" hidden></div>
      </div>
      ${W && !W.descargado() ? `<div id="vzBaja" class="voz-baja">
        <b>Mejor reconocimiento de voz</b>
        <span>Entiende mejor los nombres de tus productos, también con ruido, y funciona sin internet. Se baja una sola vez (unos <b class="vz-mb">${W.conf().mb}</b> MB): mejor con wifi.<span class="vz-lento" ${W.conf().rapido ? 'hidden' : ''}> En este celular puede tardar varios segundos en entender cada venta.</span></span>
        <div class="voz-barra" hidden><i></i></div>
        <button id="vzBajar" class="btn light block">Bajar reconocedor de voz</button>
      </div>` : ''}
      <div class="row" style="gap:8px;margin-top:12px">
        <input id="vzIn" class="input" placeholder="O escríbela aquí" aria-label="Escribir la venta" ${hayMic ? '' : 'autofocus'}>
        <button id="vzOk" class="btn sm" style="min-height:48px">Listo</button>
      </div>
      <div id="vzRes"></div>
      ${hayMic ? `<p id="vzPriv" class="small muted" style="margin-top:14px">${notaPrivacidad()}</p>` : ''}`, body => {
      const estado = t => { const e = $('#vzEstado'); if (e) e.textContent = t; };
      const mostrarTexto = t => { const e = $('#vzTexto'); e.hidden = !t; e.textContent = t ? `“${t}”` : ''; };
      const enHoja = () => document.body.contains(body);

      function entender(textos) {
        res = window.CaseritoVoz.mejorDe(textos.filter(Boolean), S.products, { populares });
        mostrarTexto(res.texto);
        pintar();
      }
      $('#vzOk').onclick = () => { const t = $('#vzIn').value.trim(); if (t) entender([t]); };
      $('#vzIn').onkeydown = e => { if (e.key === 'Enter') $('#vzOk').click(); };
      if (!hayMic) return pintar();
      const mic = $('#vzMic');

      // Descarga del modelo de Whisper
      const baja = $('#vzBaja');
      if (baja) W.listaConf.then(c => { if (!enHoja()) return; baja.querySelector('.vz-mb').textContent = c.mb; baja.querySelector('.vz-lento').hidden = c.rapido; });
      if (baja) $('#vzBajar').onclick = () => {
        const boton = $('#vzBajar'), barra = baja.querySelector('.voz-barra'), relleno = barra.querySelector('i');
        boton.disabled = true; boton.textContent = 'Bajando…'; barra.hidden = false;
        const archivos = {};
        W.cargar(m => {
          if (!enHoja()) return;
          if (m.tipo === 'progreso' && m.total) {
            archivos[m.archivo] = [m.cargado, m.total];
            const v = Object.values(archivos), hecho = v.reduce((a, x) => a + x[0], 0), total = Math.max(v.reduce((a, x) => a + x[1], 0), W.conf().mb * 1e6);
            relleno.style.width = Math.min(100, hecho / total * 100).toFixed(0) + '%';
            boton.textContent = `Bajando… ${Math.round(hecho / 1e6)} de ${Math.round(total / 1e6)} MB`;
          } else if (m.tipo === 'listo') {
            baja.remove(); $('#vzPriv').textContent = notaPrivacidad();
            toast('Listo: ahora la voz se entiende dentro de tu celular');
          } else if (m.tipo === 'error') {
            boton.disabled = false; boton.textContent = 'No se pudo bajar. Reintentar'; barra.hidden = true;
          }
        });
      };
      else if (conWhisper()) W.cargar();      // abre el modelo mientras el bodeguero habla

      async function dictarConWhisper() {
        if (ocupado) return;
        if (oyendo) {                          // segundo toque: terminó de hablar
          oyendo = false; ocupado = true; mic.classList.remove('on'); mic.disabled = true;
          estado('Entendiendo… unos segundos');
          try {
            const audio = await rec.detener();
            if (!W.hayVoz(audio)) { estado('No te escuché. Aprieta y habla cerca del celular.'); return; }
            const t0 = Date.now();
            const { texto } = await W.transcribir(audio, W.armarPrompt(S.products, populares));
            if (!enHoja() || rec.cancelado) return;
            if (!texto) { estado('No te entendí. Intenta de nuevo, más cerca del celular.'); return; }
            entender([texto]);
            estado(`Revisa la venta (${((Date.now() - t0) / 1000).toFixed(1)} s). Puedes volver a dictar.`);
          } catch (err) {
            estado('No se pudo entender. Intenta de nuevo o escribe la venta.');
          } finally { ocupado = false; mic.disabled = false; }
          return;
        }
        try {
          const g = await W.grabar();
          rec = { detener: g.detener, cancelado: false, stop() { this.cancelado = true; oyendo = false; g.detener().catch(() => {}); } };
          oyendo = true; mic.classList.add('on'); estado('Te escucho… toca otra vez cuando termines');
          g.terminado.then(() => { if (oyendo && enHoja()) dictarConWhisper(); });   // tope de 15 s
        } catch (err) {
          estado(err && err.name === 'NotAllowedError' ? 'Permite el micrófono para dictar (o escribe la venta).' : 'No se pudo usar el micrófono.');
        }
      }

      function dictarConNavegador() {
        if (!SR) { estado('Primero baja el reconocedor de voz, o escribe la venta.'); return; }
        if (oyendo) { rec.stop(); return; }
        rec = new SR();
        rec.lang = 'es-PE'; rec.interimResults = true; rec.maxAlternatives = 4; rec.continuous = false;
        rec.onstart = () => { oyendo = true; mic.classList.add('on'); estado('Te escucho… di la venta'); };
        rec.onresult = e => {
          const r = e.results[e.results.length - 1];
          mostrarTexto(r[0].transcript);
          if (r.isFinal) entender([...r].map(a => a.transcript));
        };
        rec.onerror = e => {
          estado(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Permite el micrófono para dictar (o escribe la venta).'
            : e.error === 'no-speech' ? 'No te escuché. Aprieta y habla cerca del celular.'
            : e.error === 'network' ? 'Sin internet no se puede dictar. Escribe la venta.' : 'No se pudo escuchar. Intenta de nuevo.');
        };
        rec.onend = () => { oyendo = false; mic.classList.remove('on'); estado(res ? 'Revisa la venta. Puedes volver a dictar.' : 'Aprieta el micrófono y di la venta.'); };
        try { rec.start(); } catch (err) { estado('No se pudo usar el micrófono.'); }
      }

      mic.onclick = () => (conWhisper() ? dictarConWhisper() : dictarConNavegador());

      function pintar() {
        const box = $('#vzRes');
        if (!res) { box.innerHTML = ''; return; }
        res.items = res.items.filter(it => prod(it.pid));
        res.items.forEach(it => { it.alternativas = it.alternativas.filter(id => prod(id)); });
        const total = res.items.reduce((s, it) => s + it.qty * prod(it.pid).price, 0);
        const filas = res.items.map((it, i) => {
          const p = prod(it.pid);
          const opciones = [it.pid, ...it.alternativas];
          const sel = it.dudoso && opciones.length > 1
            ? `<select class="input voz-sel" data-i="${i}" aria-label="Cambiar producto">${opciones.map(id => { const o = prod(id); return `<option value="${id}" ${id === it.pid ? 'selected' : ''}>${esc(fullName(o))} · ${money(o.price)}</option>`; }).join('')}</select>`
            : '';
          const poco = it.qty > p.stock ? `<div class="small" style="color:var(--bad)">Solo quedan ${p.stock}</div>` : '';
          return `<div class="li">${pimg(p)}<div class="main"><div class="name">${esc(fullName(p))}</div>
            <div class="meta num">${money(p.price)} c/u · ${money(p.price * it.qty)}${it.dudoso ? ' · <b style="color:var(--warn)">¿este?</b>' : ''}</div>${sel}${poco}</div>
            <div class="qtyctl"><button data-q="${i}" data-d="-1" aria-label="Quitar uno">${ic('minus', 'xs')}</button><span class="num">${it.qty}</span><button data-q="${i}" data-d="1" aria-label="Agregar uno">${ic('plus', 'xs')}</button></div></div>`;
        }).join('');
        const pago = res.metodo ? `${METHODS[res.metodo].badge} ${METHODS[res.metodo].n}${res.cliente ? ' · ' + esc(res.cliente) : ''}` : 'Lo eliges al cobrar';
        box.innerHTML = `
          ${res.items.length ? `<div class="subgroup-h" style="margin-top:16px">Entendí esto</div><div class="list">${filas}</div>` : `<div class="empty" style="margin-top:12px">No reconocí ningún producto de tu lista.</div>`}
          ${res.noEntendi.length ? `<div class="alert-row" style="cursor:default;margin-top:8px"><span class="ai warn">${ic('help', 'sm')}</span><span class="t"><b>No entendí: ${res.noEntendi.map(x => `“${esc(x)}”`).join(', ')}</b><span>Agrégalo tocando el producto en la pantalla Vender.</span></span></div>` : ''}
          ${res.items.length ? `<div class="result-box"><div class="rb-row"><span>Pago</span><span>${pago}</span></div><div class="rb-row"><span>Total</span><span class="rb-big num">${money(total)}</span></div></div>
          <div class="grid2" style="margin-top:12px"><button id="vzCart" class="btn light">A la canasta</button><button id="vzPay" class="btn">Cobrar ${money(total)}</button></div>` : ''}`;
        box.querySelectorAll('.voz-sel').forEach(s => s.onchange = () => { const it = res.items[+s.dataset.i]; const viejo = it.pid; it.pid = s.value; it.alternativas = [viejo, ...it.alternativas.filter(x => x !== s.value)]; it.dudoso = false; pintar(); });
        box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const it = res.items[+b.dataset.q]; it.qty += +b.dataset.d; if (it.qty <= 0) res.items.splice(+b.dataset.q, 1); pintar(); });
        const pasar = () => {
          let recortado = null;
          for (const it of res.items) {
            const p = prod(it.pid);
            if (!p) continue;
            const q = Math.min(it.qty + (ui.cart[it.pid] || 0), p.stock);
            if (q < it.qty + (ui.cart[it.pid] || 0)) recortado = p;
            if (q > 0) ui.cart[it.pid] = q;
          }
          if (recortado) toast(`Solo quedan ${recortado.stock} de ${esc(fullName(recortado))}`);
          return Object.keys(ui.cart).length > 0;
        };
        const c = $('#vzCart'), pay = $('#vzPay');
        if (c) c.onclick = () => { if (rec && oyendo) rec.stop(); pasar(); closeSheet(); renderPOS(); };
        if (pay) pay.onclick = () => { if (rec && oyendo) rec.stop(); if (pasar()) { renderPOS(); openCheckout({ metodo: res.metodo, cliente: res.cliente }); } };
      }
    });
  }

  // =====================================================================
  // INVENTARIO (agrupado por categoría, personalizable)
  // =====================================================================
  // ---------- Escanear código de barras (docs/specs/escaner.md) ----------
  // modo 'vender': cada código suma 1 a la canasta · modo 'inventario': abre "Llegó mercadería"
  async function openScanner(modo) {
    const E = window.CaseritoEscaner;
    const conCamara = E && await E.soportado();
    const leidos = [];                         // en Vender: lo que se sumó en esta hoja
    sheet('Escanear', `
      ${conCamara ? `<div class="scan-cam"><video id="scV" aria-label="Cámara"></video><div class="scan-marco"></div></div>` : ''}
      <div id="scEstado" class="muted" style="margin:10px 0;text-align:center">${conCamara ? 'Apunta al código de barras del producto.' : 'Este celular no lee códigos con la cámara. Escribe el código o usa un lector.'}</div>
      <form id="scF" class="row" style="gap:8px">
        <input id="scIn" class="input num" inputmode="numeric" placeholder="${conCamara ? '¿No lo lee? Escribe el código' : 'Código de barras'}" aria-label="Código de barras" autocomplete="off" ${conCamara ? '' : 'autofocus'}>
        <button class="btn sm" style="min-height:48px">Buscar</button>
      </form>
      <div id="scRes"></div>`, async body => {
      const estado = (t, cls) => { const e = $('#scEstado'); if (e) { e.textContent = t; e.className = cls || 'muted'; e.style.cssText = 'margin:10px 0;text-align:center'; } };
      const enHoja = () => document.body.contains(body);
      const pintar = () => {
        if (modo !== 'vender' || !enHoja()) return;
        const total = cartTotal();
        $('#scRes').innerHTML = leidos.length ? `<div class="subgroup-h" style="margin-top:12px">En la canasta</div>
          <div class="list">${Object.entries(ui.cart).map(([id, q]) => { const p = prod(id); return `<div class="li">${pimg(p)}<div class="main"><div class="name">${esc(fullName(p))}</div><div class="meta num">${q} × ${money(p.price)}</div></div><div class="end num">${money(q * p.price)}</div></div>`; }).join('')}</div>
          <div class="grid2" style="margin-top:12px"><button class="btn light" id="scListo">Listo</button><button class="btn" id="scPay">Cobrar ${money(total)}</button></div>` : '';
        const l = $('#scListo'), c = $('#scPay');
        if (l) l.onclick = () => { closeSheet(); renderPOS(); };
        if (c) c.onclick = () => { renderPOS(); openCheckout(); };
      };
      // Producto que no está en la lista: se busca en el catálogo de gaseosas; si no, se ofrece crearlo
      const noEsta = codigo => {
        const c = E.buscar(codigo, window.CASERITO_CATALOGO || []);
        estado(`El código ${codigo} no está en tu lista.`, 'down');
        $('#scRes').innerHTML = c ? `<div class="card" style="margin-top:10px"><div class="li" style="padding:0">${pimg(c)}<div class="main"><div class="name">${esc(c.name)} ${esc(c.size)}</div><div class="meta">${esc(c.envase || '')} · en súper ${money(c.price)}</div></div></div>
            <button class="btn block" id="scAdd" style="margin-top:10px">${ic('plus', 'sm')} Agregar a mi lista</button></div>`
          : `<button class="btn light block" id="scNew" style="margin-top:10px">${ic('plus', 'sm')} Crear producto con este código</button>`;
        if (c) $('#scAdd').onclick = () => unaVez('sku:' + c.sku, async () => {
          const ok = await guardar(d => d.guardarProducto(delCatalogo(c)));
          if (!ok) return;
          const p = ok.r;
          render();
          toast(`${esc(fullName(p))} agregado`, deshacer(d => d.eliminarProducto(p.id)));
          openMove(p.id, 'in');                // sin stock todavía: lo siguiente es registrar lo que llegó
        });
        else $('#scNew').onclick = () => openProductForm(null, codigo);
      };
      const leer = codigo => {
        if (!enHoja()) return;
        const p = E.buscar(codigo, S.products);
        if (!p) return noEsta(codigo);
        E.pitido();
        if (modo === 'inventario') return openMove(p.id, 'in');
        const antes = ui.cart[p.id] || 0;
        addToCart(p.id, true);
        if ((ui.cart[p.id] || 0) > antes) { leidos.push(p.id); estado(`+1 ${fullName(p)}`, 'up'); } else estado(p.stock <= 0 ? `${fullName(p)} está agotado` : `Solo quedan ${p.stock} de ${fullName(p)}`, 'down');
        pintar();
      };
      $('#scF').onsubmit = e => { e.preventDefault(); const v = $('#scIn').value.trim(); if (v) { $('#scIn').value = ''; leer(E ? E.normalizar(v) : v); } };
      if (conCamara) {
        try {
          const apagar = await E.abrir($('#scV'), leer);
          if (enHoja()) alCerrarHoja = apagar; else apagar();
        } catch (err) {
          estado(err && err.name === 'NotAllowedError' ? 'Permite la cámara para escanear, o escribe el código.' : 'No se pudo abrir la cámara. Escribe el código.');
          const cam = body.querySelector('.scan-cam'); if (cam) cam.remove();
        }
      }
    });
  }

  function renderInventory() {
    const q = ui.invQuery.toLowerCase();
    let list = S.products.filter(p => fullName(p).toLowerCase().includes(q) || (p.brand || '').toLowerCase().includes(q));
    if (ui.invFilter === 'Por acabarse') list = list.filter(p => p.stock <= p.min);
    const invCost = S.products.reduce((s, p) => s + p.stock * p.cost, 0);
    const em = ui.editMode;
    const row = p => `
      <button class="li" data-action="product" data-v="${p.id}">
        ${em ? `<span class="check ${ui.selected.has(p.id) ? 'on' : ''}">${ui.selected.has(p.id) ? ic('check', 'xs') : ''}</span>` : ''}
        ${pimg(p)}
        <div class="main"><div class="name">${esc(fullName(p))}</div><div class="meta num">Costo ${money(p.cost)} · Venta ${money(p.price)}</div></div>
        <div class="end">${stockBadge(p)}</div></button>`;
    let groups = '';
    for (const c of cats()) {
      const g = list.filter(p => p.cat === c); if (!g.length) continue;
      const closed = ui.invClosed[c] && !q;
      const value = g.reduce((s, p) => s + p.stock * p.cost, 0);
      const lows = g.filter(p => p.stock <= p.min).length;
      const brands = [...new Set(g.map(p => p.brand || ''))].sort(az);
      const body = brands.length > 1 || brands[0]
        ? brands.map(b => `${b ? `<div class="subgroup-h">${esc(b)}</div>` : ''}${g.filter(p => (p.brand || '') === b).sort((x, y) => x.price - y.price).map(row).join('')}`).join('')
        : g.sort((x, y) => x.name.localeCompare(y.name)).map(row).join('');
      groups += `<section class="group ${closed ? 'closed' : ''}">
        <div class="row between">
          <button class="group-h" data-action="toggle-group" data-v="${esc(c)}" aria-expanded="${!closed}"><span><b>${esc(c)}</b> <span>· ${g.length} productos${lows ? ` · <span class="down">${lows} por acabarse</span>` : ''} · ${money0(value)}</span></span>${ic('chevd', 'sm')}</button>
          ${em ? `<button class="link" data-action="select-group" data-v="${esc(c)}">Todos</button>` : ''}
        </div>
        <div class="group-b card flush">${body}</div></section>`;
    }
    view.innerHTML = `
      <div class="row between"><h1>Inventario</h1>
        <div class="row" style="gap:6px;margin-top:12px">
          <button class="btn sm light" data-action="edit-mode">${em ? 'Listo' : ic('edit', 'xs') + ' Editar lista'}</button>
        </div></div>
      ${em || !S.products.length ? '' : `<div class="grid2 inv-dos">
        <button class="btn" data-action="restock"><b>${ic('in', 'sm')} Llegó mercadería</b><small>Más de lo que ya vendes</small></button>
        <button class="btn light" data-action="add-menu"><b>${ic('plus', 'sm')} Producto nuevo</b><small>Algo que no vendías</small></button></div>`}
      <div class="grid3" style="margin:10px 0 12px">
        <div class="kpi"><div class="k-l">Productos</div><div class="k-v">${S.products.length}</div></div>
        <div class="kpi"><div class="k-l">Por acabarse</div><div class="k-v ${lowStock().length ? 'down' : ''}">${lowStock().length}</div></div>
        <div class="kpi"><div class="k-l">Valor</div><div class="k-v num" style="font-size:16px">${amt(money0(invCost))}</div></div>
      </div>
      <div class="search">${ic('search', 'sm')}<input id="invQ" class="input" placeholder="Buscar producto o marca" value="${esc(ui.invQuery)}" aria-label="Buscar en inventario"></div>
      <div class="chips">
        ${['Todos', 'Por acabarse'].map(c => `<button class="chip ${ui.invFilter === c ? 'on' : ''}" data-action="inv-filter" data-v="${c}">${c}</button>`).join('')}
        <button class="chip" data-action="scan" data-v="inventario">${ic('scan', 'xs')} Escanear</button>
        <button class="chip" data-action="catalog">${ic('grid', 'xs')} Catálogo de gaseosas</button>
        <button class="chip" data-action="categories">${ic('folder', 'xs')} Categorías</button>
      </div>
      ${em ? '<div class="muted small" style="margin:4px 2px">Marca los productos que no vendes y quítalos de tu lista.</div>' : ''}
      ${groups || `<div class="empty"><span class="circ">${ic('box')}</span>${S.products.length ? 'No hay productos aquí' : 'Todavía no tienes productos.<br><button class="btn" data-action="add-menu" style="margin-top:12px">Agregar mi primer producto</button>'}</div>`}
      ${em ? '<div class="pos-pad"></div>' : ''}
      ${em ? `<div class="editbar"><span class="muted"><b>${ui.selected.size}</b> seleccionados</span><button class="btn sm danger" data-action="remove-selected" ${ui.selected.size ? '' : 'disabled'}>${ic('trash', 'xs')} Quitar de mi lista</button></div>` : ''}`;
    const inp = $('#invQ');
    inp.oninput = () => { ui.invQuery = inp.value; const pos = inp.selectionStart; renderInventory(); const n = $('#invQ'); n.focus(); n.setSelectionRange(pos, pos); };
  }
  function stockBadge(p) {
    if (p.stock <= 0) return '<span class="badge bad">Agotado</span>';
    if (p.stock <= p.min) return `<span class="badge bad">${p.stock} und</span>`;
    if (p.stock <= p.min * 1.5) return `<span class="badge warn">${p.stock} und</span>`;
    return `<span class="badge good">${p.stock} und</span>`;
  }
  function removeSelected() {
    const ids = [...ui.selected]; if (!ids.length) return;
    if (!confirm(`¿Quitar ${ids.length} producto${ids.length > 1 ? 's' : ''} de tu lista? Las ventas anteriores se conservan.`)) return;
    unaVez('quitar', async () => {
      if (!await guardar(d => d.eliminarProducto(ids))) return;
      ui.selected.clear(); ui.editMode = false; render();
      toast(`${ids.length} producto${ids.length > 1 ? 's' : ''} quitado${ids.length > 1 ? 's' : ''}`, deshacer(d => d.restaurarProducto(ids)));
    });
  }
  function openAddMenu() {
    sheet('Producto nuevo', `
      <p class="muted" style="margin:0 0 10px">Para algo que <b>todavía no vendes</b> en tu bodega.</p>
      <button class="alert-row" data-action="catalog"><span class="ai brand">${ic('grid', 'sm')}</span><span class="t"><b>Elegir del catálogo de gaseosas</b><span>${(window.CASERITO_CATALOGO || []).length} gaseosas que se venden en el Perú, con foto y precio de referencia</span></span>${ic('chev', 'sm')}</button>
      <button class="alert-row" data-action="new-product"><span class="ai warn">${ic('edit', 'sm')}</span><span class="t"><b>Crear producto propio</b><span>Cualquier producto, con tu propia foto</span></span>${ic('chev', 'sm')}</button>
      ${S.products.length ? `<button class="btn ghost block" data-action="restock" style="height:auto;padding:10px 14px">${ic('in', 'sm')} ¿Ya lo vendes y llegó más? Anótalo aquí</button>` : ''}`);
  }

  // ---------- Catálogo de gaseosas ----------
  // Ficha del catálogo convertida en producto de la bodega (todavía sin stock)
  const delCatalogo = c => ({ sku: c.sku, name: c.name, size: c.size, brand: c.brand, img: c.img, barcode: c.barcode, cat: 'Gaseosas', cost: c.cost, price: c.price, stock: 0, min: 6 });
  function openCatalog(brand) {
    const CAT = window.CASERITO_CATALOGO || [];
    let b = brand || 'Todas', q = '';
    sheet('Catálogo de gaseosas', `
      <div class="search">${ic('search', 'sm')}<input id="ctQ" class="input" placeholder="Buscar: Inca Kola 1.5, lata…" aria-label="Buscar en catálogo"></div>
      <div class="chips" id="ctB"></div>
      <div id="ctL"></div>
      <p class="muted small">Precios sugeridos de referencia en Lima; puedes cambiarlos. Algunas fotos son referenciales.</p>`, body => {
      const paint = () => {
        if (!$('#ctB') || !document.body.contains(body)) return;       // la hoja ya es otra
        $('#ctB').innerHTML = ['Todas', ...window.CASERITO_MARCAS].map(x => `<button class="chip ${b === x ? 'on' : ''}" data-b="${esc(x)}">${x === 'Todas' ? 'Todas las marcas' : esc(x)}</button>`).join('');
        const items = CAT.filter(c => (b === 'Todas' || c.brand === b) && `${c.name} ${c.size} ${c.envase}`.toLowerCase().includes(q));
        const brands = [...new Set(items.map(c => c.brand))];
        $('#ctL').innerHTML = brands.map(br => `<div class="subgroup-h">${esc(br)}</div>` + items.filter(c => c.brand === br).map(c => {
          const have = S.products.some(p => p.sku === c.sku);
          return `<div class="li">${pimg(c)}<div class="main"><div class="name">${esc(c.name)} ${esc(c.size)}</div><div class="meta">${esc(c.envase)} · en súper ${money(c.price)}</div></div>
            ${have ? `<span class="badge good">${ic('check', 'xs')} En tu lista</span>` : `<button class="btn sm ghost" data-sku="${c.sku}">${ic('plus', 'xs')} Agregar</button>`}</div>`;
        }).join('')).join('') || `<div class="empty">Sin resultados</div>`;
        body.querySelectorAll('[data-b]').forEach(x => x.onclick = () => { b = x.dataset.b; paint(); });
        body.querySelectorAll('[data-sku]').forEach(x => x.onclick = () => unaVez('sku:' + x.dataset.sku, async () => {
          const c = CAT.find(k => k.sku === x.dataset.sku);
          if (S.products.some(p => p.sku === c.sku)) return paint();    // ya se agregó en otra pestaña
          const ok = await guardar(d => d.guardarProducto(delCatalogo(c)));
          if (!ok) return;
          const p = ok.r;
          const repintar = () => { paint(); render(); };
          repintar();
          toast(`${esc(fullName(p))} agregado. Registra su stock cuando llegue.`, deshacer(d => d.eliminarProducto(p.id), repintar));
        }));
      };
      $('#ctQ').oninput = e => { q = e.target.value.toLowerCase(); paint(); };
      paint();
    });
  }

  // ---------- Categorías ----------
  function openCategories() {
    const paint = () => sheet('Mis categorías', `
      <div class="muted small" style="margin-bottom:8px">Cambia el nombre de una categoría o crea una nueva al editar un producto.</div>
      ${cats().map(c => { const n = S.products.filter(p => p.cat === c).length; const col = catColor(c);
        return `<div class="cat-row"><span class="circ" style="background:${col}1a;color:${col}">${ic('folder', 'sm')}</span>
          <div style="flex:1"><b>${esc(c)}</b><div class="muted small">${n} productos</div></div>
          <button class="btn sm light" data-ren="${esc(c)}">${ic('edit', 'xs')} Renombrar</button></div>`; }).join('')}`, body => {
      body.querySelectorAll('[data-ren]').forEach(x => x.onclick = () => {
        const old = x.dataset.ren; const nu = (prompt(`Nuevo nombre para "${old}"`, old) || '').trim();
        if (!nu || nu === old) return;
        unaVez('categoria', async () => {
          const ok = await guardar(d => d.renombrarCategoria(old, nu));
          if (!ok) return;
          const { anterior, nueva, ids } = ok.r;
          render(); paint();
          toast(`Categoría renombrada a ${esc(nueva)}`, deshacer(d => d.renombrarCategoria(nueva, anterior, { ids })));
        });
      });
    });
    paint();
  }

  // ---------- Ficha de producto ----------
  function openProduct(id) {
    const p = prod(id); if (!p) return;
    const st = productStats(salesBetween(Date.now() - 30 * DAY, Date.now() + DAY)).find(x => x.p.id === id);
    const perDay = st.qty / 30;
    const daysLeft = perDay > 0 ? Math.floor(p.stock / perDay) : null;
    const hist = S.moves.filter(m => m.pid === id).sort((a, b) => b.ts - a.ts).slice(0, 6);
    sheet(fullName(p), `
      <div class="row" style="margin-bottom:12px">${pimg(p, 'lg')}<div><div class="muted">${esc(p.cat)}${p.brand ? ' · ' + esc(p.brand) : ''}</div><div style="font-size:22px;font-weight:700" class="num">${money(p.price)}</div>${stockBadge(p)}</div></div>
      <div class="grid3">
        <div class="kpi"><div class="k-l">Stock</div><div class="k-v">${p.stock}</div><div class="k-d">mínimo ${p.min}</div></div>
        <div class="kpi"><div class="k-l">Vendidos 30 d</div><div class="k-v">${st.qty}</div><div class="k-d">${perDay.toFixed(1)} por día</div></div>
        <div class="kpi"><div class="k-l">Alcanza</div><div class="k-v">${daysLeft === null ? '—' : daysLeft}</div><div class="k-d">días aprox.</div></div>
      </div>
      <div class="result-box">
        <div class="rb-row"><span>Precio de costo</span><b class="num">${money(p.cost)}</b></div>
        <div class="rb-row"><span>Ganas por unidad</span><b class="num up">${money(p.price - p.cost)} (${pct((p.price - p.cost) / (p.price || 1))})</b></div>
        <div class="rb-row"><span>Ganancia últimos 30 días</span><b class="num">${money(st.profit)}</b></div>
      </div>
      <div class="spacer"></div>
      <div class="grid2"><button class="btn" data-action="move-in" data-v="${id}">${ic('in', 'sm')} Llegó más</button><button class="btn light" data-action="move-out" data-v="${id}">${ic('out', 'sm')} Salida o merma</button></div>
      <div class="spacer"></div>
      <button class="btn ghost block" data-action="edit-product" data-v="${id}">${ic('edit', 'sm')} Editar producto</button>
      <div class="sec-title"><h3>Entradas y salidas</h3></div>
      <div class="list">${hist.map(moveRow).join('') || '<div class="muted small">Sin movimientos registrados.</div>'}</div>`);
  }
  function openMove(id, type) {
    const isIn = type === 'in';
    if (!S.products.length) {
      return sheet(isIn ? 'Llegó mercadería' : 'Salida o merma', `<div class="empty"><span class="circ">${ic('in')}</span>Primero agrega tus productos. Después anotas aquí lo que llega.<br>
        <button class="btn" data-action="add-menu" style="margin-top:12px">${ic('plus', 'xs')} Agregar producto</button></div>`);
    }
    const opts = [...S.products].sort((a, b) => (a.stock <= a.min ? 0 : 1) - (b.stock <= b.min ? 0 : 1) || fullName(a).localeCompare(fullName(b)));
    sheet(isIn ? 'Llegó mercadería' : 'Salida o merma', `
      ${isIn ? '<p class="muted" style="margin:0 0 10px">Para sumar unidades de algo que <b>ya está en tu lista</b>.</p>' : ''}
      <form id="fMove">
        <div class="field"><label for="mP">Producto</label>
          <select id="mP" class="input" required>${id ? '' : '<option value="">Elige un producto…</option>'}${opts.map(p => `<option value="${p.id}" ${p.id === id ? 'selected' : ''}>${esc(fullName(p))} (hay ${p.stock})${p.stock <= p.min ? ' · por acabarse' : ''}</option>`).join('')}</select></div>
        <div class="field"><label for="mQ">Cantidad (unidades)</label><input id="mQ" class="input num" type="number" inputmode="numeric" min="1" step="1" required autofocus></div>
        ${isIn ? `<div class="field"><label for="mC">Costo por unidad (opcional, actualiza el costo)</label><input id="mC" class="input num" type="number" inputmode="decimal" step="0.01" min="0"></div>` :
        `<div class="chips">${['Merma o vencido', 'Consumo propio', 'Se rompió', 'Yapa'].map(n => `<button type="button" class="chip" data-n="${n}">${n}</button>`).join('')}</div>`}
        <div class="field"><label for="mN">Nota</label><input id="mN" class="input" value="${isIn ? 'Compra a distribuidor' : 'Merma o vencido'}"></div>
        <div id="mHint" class="muted small" style="margin-bottom:10px"></div>
        <button class="btn block">${isIn ? 'Sumar al inventario' : 'Restar del inventario'}</button>
      </form>${isIn && !id ? `<div class="spacer"></div><button class="btn ghost block" data-action="add-menu">${ic('plus', 'xs')} ¿No está en la lista? Producto nuevo</button>` : ''}`, body => {
      body.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { $('#mN').value = b.dataset.n; });
      const hint = () => { const p = prod($('#mP').value); const q = +$('#mQ').value || 0;
        $('#mHint').textContent = p ? `Quedará en ${isIn ? p.stock + q : p.stock - q} unidades.` : ''; };
      $('#mP').onchange = hint; $('#mQ').oninput = hint;
      $('#fMove').onsubmit = e => {
        e.preventDefault();
        const p = prod($('#mP').value); const q = Math.floor(+$('#mQ').value);
        if (!p || !(q > 0)) return;
        if (!isIn && q > p.stock) { toast(`No puedes sacar más de ${p.stock}`); return; }
        const mov = { pid: p.id, type, qty: q, note: $('#mN').value.trim() };
        if (isIn && $('#mC').value) mov.cost = +$('#mC').value;
        unaVez('movimiento', async () => {
          const ok = await guardar(d => d.registrarMovimiento(mov));
          if (!ok) return;
          const m = ok.r;
          closeSheet(); render();
          toast(`${isIn ? '+' : '−'}${q} ${esc(fullName(p))}`, deshacer(d => d.deshacerMovimiento(m.id)));
        });
      };
      hint();
    });
  }
  // codigo: para crear un producto desde el escáner con su código ya puesto
  function openProductForm(id, codigo) {
    const p = id ? prod(id) : { name: '', size: '', brand: '', cat: 'Abarrotes', cost: '', price: '', stock: '', min: 5, img: '', barcode: codigo || '' };
    const allCats = cats();
    sheet(id ? 'Editar producto' : 'Nuevo producto', `
      <form id="fProd">
        <div class="row" style="margin-bottom:12px"><div id="pPrev">${pimg(p.name ? p : { name: '?', cat: p.cat, img: p.img }, 'lg')}</div>
          <div style="flex:1"><label class="btn sm light" style="cursor:pointer">${ic('camera', 'xs')} ${p.img ? 'Cambiar foto' : 'Tomar o elegir foto'}<input id="pFile" type="file" accept="image/*" capture="environment" hidden></label>
          ${p.img ? '<button type="button" id="pNoImg" class="link" style="display:block">Quitar foto</button>' : ''}</div></div>
        <div class="field"><label for="pN">Nombre</label><input id="pN" class="input" required value="${esc(p.name)}" placeholder="Ej. Leche evaporada" ${id ? '' : 'autofocus'}></div>
        <div class="grid2">
          <div class="field"><label for="pSz">Tamaño</label><input id="pSz" class="input" value="${esc(p.size || '')}" placeholder="Ej. 500 ml"></div>
          <div class="field"><label for="pB">Marca</label><input id="pB" class="input" value="${esc(p.brand || '')}" placeholder="Opcional"></div>
        </div>
        <div class="field"><label for="pBar">Código de barras</label><input id="pBar" class="input num" inputmode="numeric" value="${esc(p.barcode || '')}" placeholder="Opcional"></div>
        <div class="field"><label for="pC">Categoría</label><input id="pC" class="input" list="catList" value="${esc(p.cat)}" placeholder="Elige o escribe una nueva"><datalist id="catList">${allCats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
        <div class="grid2">
          <div class="field"><label for="pCo">Costo (S/)</label><input id="pCo" class="input num" type="number" inputmode="decimal" step="0.01" min="0" required value="${p.cost}"></div>
          <div class="field"><label for="pPr">Precio de venta (S/)</label><input id="pPr" class="input num" type="number" inputmode="decimal" step="0.01" min="0.01" required value="${p.price}"></div>
          <div class="field"><label for="pSt">Stock actual</label><input id="pSt" class="input num" type="number" inputmode="numeric" min="0" step="1" required value="${p.stock}"></div>
          <div class="field"><label for="pMi">Avisarme si baja de</label><input id="pMi" class="input num" type="number" inputmode="numeric" min="0" step="1" required value="${p.min}"></div>
        </div>
        <div id="pHint" class="muted small" style="margin-bottom:10px"></div>
        <button class="btn block">${id ? 'Guardar cambios' : 'Crear producto'}</button>
        ${id ? `<div class="spacer"></div><button type="button" id="pDel" class="btn danger block">${ic('trash', 'sm')} Quitar de mi lista</button>` : ''}
      </form>`, body => {
      let img = p.img || '';
      const prev = () => { $('#pPrev').innerHTML = pimg({ name: $('#pN').value || '?', cat: $('#pC').value || 'Otros', img }, 'lg'); };
      $('#pFile').onchange = e => {
        const f = e.target.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = () => { const im = new Image(); im.onload = () => {
          const c = document.createElement('canvas'); const s = 240; c.width = c.height = s;
          const k = Math.min(s / im.width, s / im.height); const w = im.width * k, h = im.height * k;
          const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, s, s); x.drawImage(im, (s - w) / 2, (s - h) / 2, w, h);
          img = c.toDataURL('image/jpeg', 0.8); prev();
        }; im.src = r.result; };
        r.readAsDataURL(f);
      };
      const noImg = $('#pNoImg'); if (noImg) noImg.onclick = () => { img = ''; prev(); };
      const hint = () => { const c = +$('#pCo').value, pr = +$('#pPr').value; const h = $('#pHint');
        if (c && pr) h.innerHTML = pr < c ? '<span class="down">Estás vendiendo por debajo del costo.</span>' : `Ganas ${money(pr - c)} por unidad (${pct((pr - c) / pr)}).`; else h.textContent = ''; };
      $('#pCo').oninput = hint; $('#pPr').oninput = hint; hint();
      $('#fProd').onsubmit = e => {
        e.preventDefault();
        const data = { name: $('#pN').value.trim(), size: $('#pSz').value.trim(), brand: $('#pB').value.trim(), img, barcode: $('#pBar').value.replace(/\D/g, ''),
          cat: $('#pC').value.trim() || 'Otros', cost: +$('#pCo').value, price: +$('#pPr').value, stock: Math.floor(+$('#pSt').value), min: Math.floor(+$('#pMi').value) };
        // Al editar solo se envía lo que se cambió: así no se pisa el stock de una venta hecha mientras tanto (otra pestaña)
        const cambios = id ? { id } : data;
        if (id) for (const [k, v] of Object.entries(data)) if (v !== (p[k] ?? '')) cambios[k] = v;
        const clave = x => norm([x.name, x.size, x.brand].filter(Boolean).join(' ')).replace(/\s+/g, ' ').trim();
        if (!data.name) { $('#pN').focus(); return toast('Escribe el nombre del producto'); }
        if (!(data.price > 0)) { $('#pPr').focus(); return toast('El precio de venta debe ser mayor que cero'); }
        // Se pregunta solo si cambió lo que se está avisando
        const cambioPrecio = !id || data.price !== p.price || data.cost !== p.cost;
        if (cambioPrecio && data.price < data.cost &&
            !confirm(`El precio (${money(data.price)}) es menor que el costo (${money(data.cost)}). Perderías plata en cada venta. ¿Guardar igual?`)) return;
        if ((!id || clave(data) !== clave(p)) && S.products.some(x => x.id !== id && clave(x) === clave(data)) &&
            !confirm(`Ya tienes "${fullName(data)}" en tu lista. ¿Guardar otro igual?`)) return;
        unaVez('producto', async () => {
          if (!await guardar(d => d.guardarProducto(cambios))) return;
          closeSheet(); render(); toast(id ? 'Producto actualizado' : `${esc(data.name)} agregado`);
        });
      };
      if (id) $('#pDel').onclick = () => {
        if (!confirm(`¿Quitar "${fullName(p)}" de tu lista? Las ventas anteriores se conservan.`)) return;
        unaVez('quitar', async () => {
          if (!await guardar(d => d.eliminarProducto(id))) return;
          closeSheet(); render();
          toast('Producto quitado', deshacer(d => d.restaurarProducto(id)));
        });
      };
    });
  }

  // =====================================================================
  // CALCULAR
  // =====================================================================
  const calc = { expr: '', tape: [] };
  function renderCalc() {
    const m = ui.calcMode;
    view.innerHTML = `<div class="calc-pag">
      <h1>Calcular</h1>
      <div class="seg">
        <button class="${m === 'calc' ? 'on' : ''}" data-action="calc-mode" data-v="calc">Calculadora</button>
        <button class="${m === 'margen' ? 'on' : ''}" data-action="calc-mode" data-v="margen">Precio</button>
        <button class="${m === 'reparto' ? 'on' : ''}" data-action="calc-mode" data-v="reparto">Repartir</button>
      </div>
      <div id="calcBody"></div></div>`;
    ({ calc: calcBasic, margen: calcMargin, reparto: calcSplit })[m]($('#calcBody'));
  }
  function calcBasic(el) {
    const keys = [['C', 'fn'], ['⌫', 'fn'], ['%', 'fn'], ['÷', 'op'], ['7'], ['8'], ['9'], ['×', 'op'], ['4'], ['5'], ['6'], ['−', 'op'], ['1'], ['2'], ['3'], ['+', 'op'], ['00'], ['0'], ['.'], ['=', 'eq']];
    el.innerHTML = `
      <div class="calc-screen" aria-live="polite"><div class="calc-ant num" id="cT"></div><div class="calc-expr" id="cE"></div><div class="calc-val num" id="cV">0</div></div>
      <div class="keys">${keys.map(([k, c]) => `<button class="key ${c || ''}" data-k="${k}" aria-label="${{ '÷': 'dividir', '×': 'multiplicar', '−': 'restar', '+': 'sumar', '⌫': 'borrar', C: 'limpiar' }[k] || k}">${k === '⌫' ? ic('back') : k}</button>`).join('')}</div>
`;
    const paint = () => {
      $('#cE').textContent = calc.expr || ' ';
      const v = evalExpr(calc.expr);
      $('#cV').textContent = v === null ? (calc.expr ? '…' : '0') : fmtNum(v);
      const u = calc.tape[calc.tape.length - 1];      // la última cuenta, para no perderla de vista
      $('#cT').textContent = u ? `${u[0]} = ${fmtNum(u[1])}` : ' ';
    };
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => press(b.dataset.k, paint));
    paint();
  }
  function press(k, paint) {
    const ops = '+−×÷';
    if (k === 'C') calc.expr = '';
    else if (k === '⌫') calc.expr = calc.expr.slice(0, -1);
    else if (k === '=') { const v = evalExpr(calc.expr); if (v !== null && calc.expr) { calc.tape.push([calc.expr, v]); calc.expr = String(+v.toFixed(6)); } }
    else if (ops.includes(k)) { if (!calc.expr) return; if (ops.includes(calc.expr.slice(-1))) calc.expr = calc.expr.slice(0, -1); calc.expr += k; }
    else calc.expr += k;
    if (navigator.vibrate) navigator.vibrate(8);
    paint();
  }
  function evalExpr(e) {
    if (!e) return 0;
    const s = e.replace(/(\d+(?:\.\d+)?)([+−])(\d+(?:\.\d+)?)%/g, (m, a, op, b) => `${a}${op}(${a}*${b}/100)`)
      .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    if (/[^0-9+\-*/().]/.test(s) || /[+\-*/.]$/.test(s)) return null;
    try { const v = Function('"use strict";return (' + s + ')')(); return isFinite(v) ? v : null; } catch (x) { return null; }
  }
  const fmtNum = v => (Math.round(v * 100) / 100).toLocaleString('es-PE', { maximumFractionDigits: 2 });

  function calcMargin(el) {
    const sug = ui.calcPrecio !== 'gano';
    el.innerHTML = `
      <div class="chips"><button class="chip ${sug ? 'on' : ''}" data-action="calc-precio" data-v="vendo">¿A cuánto lo vendo?</button><button class="chip ${sug ? '' : 'on'}" data-action="calc-precio" data-v="gano">¿Cuánto gano?</button></div>
      <div class="card">${sug ? `
        <div class="grid2">
          <div class="field"><label for="mPack">Costo de la caja (S/)</label><input id="mPack" class="input num" type="number" inputmode="decimal" step="0.1" value="27"></div>
          <div class="field"><label for="mUnits">Unidades que trae</label><input id="mUnits" class="input num" type="number" inputmode="numeric" value="12"></div>
        </div>
        <div class="field"><label for="mPct">¿Cuánto quieres ganar? <b id="mPctL">25%</b></label><input id="mPct" type="range" min="5" max="80" value="25"></div>` : `
        <div class="grid2">
          <div class="field"><label for="gC">Me cuesta (S/)</label><input id="gC" class="input num" type="number" inputmode="decimal" step="0.1" value="2.00"></div>
          <div class="field"><label for="gP">Lo vendo a (S/)</label><input id="gP" class="input num" type="number" inputmode="decimal" step="0.1" value="2.50"></div>
        </div>
        <div class="field"><label for="gQ">Si vendo (unidades al mes)</label><input id="gQ" class="input num" type="number" inputmode="numeric" value="150"></div>`}
        <div class="result-box" id="mRes"></div></div>`;
    const upd = () => {
      if (sug) {
        const pack = +$('#mPack').value, u = +$('#mUnits').value || 1, p = +$('#mPct').value / 100;
        $('#mPctL').textContent = Math.round(p * 100) + '%';
        const unit = pack / u, rounded = Math.ceil(unit / (1 - p) * 10) / 10;
        $('#mRes').innerHTML = `<div class="rb-row"><span>Precio sugerido</span><span class="rb-big num">${money(rounded)}</span></div>
          <div class="rb-row"><span>Te cuesta cada uno</span><b class="num">${money(unit)}</b></div>
          <div class="rb-row"><span>Ganas por unidad</span><b class="num up">${money(rounded - unit)}</b></div>
          <div class="rb-row"><span>Ganas por caja</span><b class="num up">${money((rounded - unit) * u)}</b></div>
          <div class="muted small">Redondeado a 10 céntimos para dar vuelto fácil.</div>`;
        return;
      }
      const c = +$('#gC').value, pr = +$('#gP').value, q = +$('#gQ').value || 0;
      $('#mRes').innerHTML = pr < c ? '<b class="down">Con ese precio pierdes plata.</b>' :
        `<div class="rb-row"><span>Al mes ganarías</span><span class="rb-big num">${money((pr - c) * q)}</span></div>
        <div class="rb-row"><span>Ganas por unidad</span><b class="num up">${money(pr - c)}</b></div>
        <div class="rb-row"><span>Ganancia sobre el precio</span><b class="num">${pct((pr - c) / (pr || 1))}</b></div>`;
    };
    const escrito = ui.calcDatos = ui.calcDatos || {};      // no se pierde al cambiar de pestaña
    el.querySelectorAll('input').forEach(i => { if (i.id in escrito) i.value = escrito[i.id]; i.oninput = () => { escrito[i.id] = i.value; upd(); }; }); upd();
  }
  function calcSplit(el) {
    const ms = monthStart(), prevMs = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).getTime();
    const opts = [
      ['Este mes', summarize(salesBetween(ms, Date.now() + DAY)).profit - expensesBetween(ms, Date.now() + DAY)],
      ['Mes pasado', summarize(salesBetween(prevMs, ms)).profit - expensesBetween(prevMs, ms)],
    ];
    el.innerHTML = `
      <div class="card">
        <div class="chips">${opts.map(([l, v]) => `<button type="button" class="chip" data-g="${v.toFixed(2)}">${l}: ${money0(v)}</button>`).join('')}</div>
        <div class="field"><label for="sG">Ganancia a repartir (S/)</label><input id="sG" class="input num" type="number" inputmode="decimal" step="0.1" value="${Math.max(0, opts[1][1]).toFixed(2)}"></div>
        <div class="grid2"><div class="field"><label for="sR">Para reponer <b id="sRL">30%</b></label><input id="sR" type="range" min="0" max="80" step="5" value="30"></div>
        <div class="field"><label for="sA">Para ahorrar <b id="sAL">10%</b></label><input id="sA" type="range" min="0" max="50" step="5" value="10"></div></div>
        <div class="field fila-p"><label>¿Entre cuántas personas?</label>
          <div class="qtyctl"><button type="button" id="sMinus" aria-label="Menos">${ic('minus', 'xs')}</button><span id="sNv" class="num">2</span><button type="button" id="sPlus" aria-label="Más">${ic('plus', 'xs')}</button></div></div>
        <div class="result-box" id="sRes"></div></div>`;
    let n = 2;
    const upd = () => {
      const g = +$('#sG').value || 0, r = +$('#sR').value / 100, a = +$('#sA').value / 100;
      $('#sRL').textContent = Math.round(r * 100) + '%'; $('#sAL').textContent = Math.round(a * 100) + '%'; $('#sNv').textContent = n;
      const rest = Math.max(0, g * (1 - r - a));
      $('#sRes').innerHTML = (r + a > 1 ? '<div class="down small">Reponer + ahorro pasa el 100%.</div>' : '') + `
        <div class="rb-row"><span>Para reponer</span><b class="num">${money(g * r)}</b></div>
        <div class="rb-row"><span>Ahorro</span><b class="num">${money(g * a)}</b></div>
        <div class="rb-row"><span>Para repartir</span><b class="num">${money(rest)}</b></div>
        <div class="rb-row" style="border-top:1px solid var(--line);margin-top:6px;padding-top:10px"><span>Le toca a cada uno</span><span class="rb-big num">${money(rest / n)}</span></div>`;
    };
    el.querySelectorAll('input').forEach(i => i.oninput = upd);
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { $('#sG').value = b.dataset.g; upd(); });
    $('#sMinus').onclick = () => { n = Math.max(1, n - 1); upd(); };
    $('#sPlus').onclick = () => { n = Math.min(10, n + 1); upd(); };
    upd();
  }

  // =====================================================================
  // ASISTENTE (reglas locales; luego se conecta una IA real)
  // =====================================================================
  const QUESTIONS = ['¿Qué tengo que reponer?', '¿Qué gaseosa se vende más?', '¿Cuánto gané este mes?', '¿Qué se vende menos?', '¿A qué hora vendo más?', '¿Quién me debe?', 'Dame un consejo'];
  function renderAI() {
    if (!ui.chat.length) ui.chat.push({ who: 'bot', text: `Hola${S.ownerName ? ', ' + S.ownerName : ''}. Reviso las ventas, el inventario y los gastos de ${S.shopName} para responderte rápido. Toca una pregunta, escríbeme o háblame con el micrófono.` });
    view.innerHTML = `
      <div class="ai-head"><img src="icon.svg" alt="" width="44" height="44"><div><b>Asistente Caserito</b><div class="muted small">Responde con tus datos</div></div></div>
      <div class="ai-note">${window.CaseritoIA.activa() ? 'IA activada: puede equivocarse, y no cambia nada de tu app. No escribas datos personales de tus clientes.' : 'Las respuestas se calculan con tus datos dentro del celular. En Ajustes puedes activar la IA.'}</div>
      <div class="chat" id="chat">${ui.chat.map(m => `<div class="msg ${m.who}${m.visto ? '' : ' nuevo'}">${m.html || esc(m.text)}</div>`).join('')}</div>
      <div class="composer">
        <div class="chips">${window.CaseritoIA.activa() ? `<button class="chip ${ui.iaWeb ? 'on' : ''}" id="aiWeb" data-action="ia-web" aria-pressed="${!!ui.iaWeb}">${ic('globe', 'xs')} Buscar en internet</button>` : ''}${QUESTIONS.map(q => `<button class="chip" data-action="ask" data-v="${esc(q)}">${esc(q)}</button>`).join('')}</div>
        <form id="aiF"><input id="aiQ" class="input" placeholder="Pregunta algo de tu bodega" aria-label="Escribe tu pregunta" autocomplete="off">${micAsistenteListo() ? `<button type="button" id="aiMic" class="btn light" aria-label="Hablar con el asistente" aria-pressed="false">${ic('mic', 'sm')}</button>` : ''}<button class="btn" aria-label="Enviar">${ic('send', 'sm')}</button></form>
      </div>`;
    $('#aiF').onsubmit = e => { e.preventDefault(); const q = $('#aiQ').value.trim(); if (q) askAI(q); };
    const mb = $('#aiMic'); if (mb) mb.onclick = hablarAlAsistente;
    ui.chat.forEach(m => { m.visto = true; });        // la animación es solo para lo recién llegado
    view.scrollTop = view.scrollHeight;
    // Una respuesta larga se lee desde su título, no desde el final
    const ult = $('#chat').lastElementChild;
    if (ult.offsetHeight > view.clientHeight - 230) view.scrollTop += ult.getBoundingClientRect().top - view.getBoundingClientRect().top - 12;
  }
  const PUNTOS = '<span class="puntos" role="status" aria-label="Escribiendo"><i></i><i></i><i></i></span>';
  // Pide internet si tocó el botón, si lo dice, o si pregunta por el dólar
  const pideInternet = q => /\b(b[uú]sca|averigua|investiga|consulta|mira)\w*\b.*\b(internet|web|google)\b|\bgooglea/i.test(q) || window.CaseritoComun.esDolar(q);
  // toque: la pregunta vino de un botón de la app; esas se contestan al instante, sin gastar IA
  function askAI(q, toque) {
    const web = ui.iaWeb || pideInternet(q), IA = window.CaseritoIA.activa();
    const local = web ? null : answer(q);
    const msg = { who: 'bot', html: PUNTOS };
    ui.iaWeb = false;
    ui.chat.push({ who: 'me', text: q }); ui.chat.push(msg); renderAI();
    const A = window.CaseritoAsistente;
    const fallo = e => { console.warn('IA', e); contestar(msg, `<i>${FALLA_IA.red}</i>\n\n${local || NO_ENTENDI}`); };
    if (web) IA ? buscarWeb(q, msg).catch(fallo) : setTimeout(() => contestar(msg, 'Para buscar en internet, primero activa la IA en <b>Ajustes → Asistente con IA</b>.'), 450);
    else if (IA && !(local && (toque || A.charla(q) || A.entenderCalculo(q)))) preguntarIA(q, msg, local).catch(fallo);
    else setTimeout(() => contestar(msg, local || NO_ENTENDI), 450);   // un momento de "escribiendo", para que no salte
  }
  // Cambia los puntitos por la respuesta, sin borrar lo que el vendedor esté escribiendo
  function contestar(msg, html) {
    msg.html = html; msg.visto = false;
    if (ui.tab !== 'ia') return;
    const caja = $('#aiQ'), escrito = caja ? caja.value : '', conFoco = caja && document.activeElement === caja;
    renderAI();
    $('#aiQ').value = escrito;
    if (conFoco) $('#aiQ').focus();
  }
  const FALLA_IA = { cupo: 'Por hoy se acabaron las preguntas con IA.', codigo: 'El código de la IA no es válido. Revísalo en Ajustes.', red: 'No pude conectar con la IA.', buscador: 'La búsqueda en internet todavía no está configurada.' };
  // Texto de la IA → HTML seguro: primero se escapa todo, luego solo negritas y guiones
  const textoIA = t => esc(t.trim()).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#+ */gm, '').replace(/^ *[-*•] +/gm, '• ').replace(/\n{3,}/g, '\n\n');
  const BOTONES = { inicio: ['goto', 'Ir a Inicio', 'inicio'], vender: ['goto', 'Ir a Vender', 'vender'], inventario: ['goto', 'Ir a Inventario', 'inventario'], calcular: ['goto', 'Ir a Calcular', 'calcular'],
    llego_mercaderia: ['restock', 'Llegó mercadería'], producto_nuevo: ['add-menu', 'Producto nuevo'], gasto: ['new-expense', 'Anotar gasto'], fiados: ['fiados', 'Ver fiados'], pagos_recibidos: ['pagos', 'Pagos recibidos'], cuadre: ['cuadre', 'Cuadre del día'], ajustes: ['settings', 'Abrir Ajustes'] };
  const consultarDatos = window.CaseritoHerramientas.crear({ estado: () => S, money, pct, fullName, METHODS, salesBetween, summarize, expensesBetween, productStats, lowStock, pendingFiado, evalExpr, reponer: sugerirPedido });
  // Conversa con la IA. Ella pide datos y la app los busca aquí; si dice una cifra que no salió de esos datos, se muestran los datos y no su texto.
  async function preguntarIA(q, msg, local) {
    const historial = ui.chat.slice(0, -2).filter(m => m.crudo).flatMap(m => [{ role: 'user', content: m.pregunta }, { role: 'assistant', content: m.crudo }]);
    const r = await window.CaseritoIA.conversar({ historial, pregunta: q, consultar: consultarDatos, apodos: window.CaseritoHerramientas.apodos(S.sales, S.products) });
    if (r.error) return contestar(msg, `<i>${FALLA_IA[r.error]}</i>\n\n${local || NO_ENTENDI}`);
    const conDatos = r.consultas.filter(c => c.r.filas && c.r.filas.length);
    let html = textoIA(r.texto);
    if (r.comprobado) { msg.pregunta = q; msg.crudo = r.texto; }
    else if (conDatos.length) html = `No pude comprobar una cifra de mi respuesta, así que te muestro tus datos:${conDatos.map(c => rTitulo(esc(c.r.titulo)) + rFilas(c.r.filas.slice(0, 12).map(f => f.map(x => esc(x)))) + (c.r.nota ? rNota(esc(c.r.nota)) : '')).join('')}`;
    else html = local || 'No tengo ese dato en tu app, y prefiero no inventarlo.';
    const b = [...new Set(r.consultas.map(c => c.r.boton).filter(Boolean))].slice(0, 2);
    contestar(msg, html + b.map(k => `<button class="btn light block ia-ir" data-action="${BOTONES[k][0]}" data-v="${BOTONES[k][2] || ''}">${BOTONES[k][1]}</button>`).join(''));
  }
  async function buscarWeb(q, msg) {
    const apodos = window.CaseritoHerramientas.apodos(S.sales, S.products);
    if (apodos.nombra(q)) return contestar(msg, 'Tu pregunta lleva el nombre de un cliente tuyo, y no lo mando a internet. Escríbela sin el nombre.');
    const r = await window.CaseritoIA.buscar(q, apodos);
    if (r.error || typeof r.texto !== 'string') return contestar(msg, FALLA_IA[r.error] || FALLA_IA.red);
    const f = (Array.isArray(r.fuentes) ? r.fuentes : []).filter(x => { try { return new URL(x.url).protocol === 'https:'; } catch (e) { return false; } }).slice(0, 5);
    contestar(msg, `<span class="ia-web">${ic('globe', 'xs')} De internet: verifica antes de decidir</span>${textoIA(r.texto)}${f.length ? `<div class="ia-fuentes">${f.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.titulo)}<small>${esc(new URL(x.url).hostname.replace(/^www\./, ''))}</small></a>`).join('')}</div>` : ''}`);
  }
  // Hablarle al asistente: la misma voz de "Dictar venta" (Whisper dentro del celular; si no, el dictado del navegador).
  // Lo que entendió se muestra como tu mensaje, así ves si te entendió bien. Preguntar no cambia ningún dato.
  const vozNavegador = () => window.SpeechRecognition || window.webkitSpeechRecognition;
  const vozWhisper = () => (window.CaseritoWhisper && window.CaseritoWhisper.soportado() ? window.CaseritoWhisper : null);
  function micAsistenteListo() { const W = vozWhisper(); return !!((W && W.descargado()) || vozNavegador()); }
  function hablarAlAsistente() {
    if (ui.micAI) { ui.micAI.parar(); return; }
    const W = vozWhisper(), SR = vozNavegador();
    const aviso = t => { const q = $('#aiQ'); if (q) q.placeholder = t; };
    const marcar = on => { const b = $('#aiMic'); if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } };
    const libre = () => { ui.micAI = null; marcar(false); const b = $('#aiMic'); if (b) b.disabled = false; };
    const enviar = t => { libre(); if (ui.tab === 'ia' && t) askAI(t); };
    if (W && W.descargado()) {
      let g = null, fin = false;
      const terminar = async () => {
        if (fin || !g) return; fin = true;
        marcar(false); $('#aiMic').disabled = true; aviso('Entendiendo… unos segundos');
        try {
          const audio = await g.detener();
          if (!W.hayVoz(audio)) { libre(); aviso('No te escuché. Aprieta el micrófono y habla cerca del celular.'); return; }
          const { texto } = await W.transcribir(audio, W.armarPrompt(S.products, {}, 'Pregunta del bodeguero sobre ventas, ganancia, fiados, stock y gastos'));
          if (!texto) { libre(); aviso('No te entendí. Intenta de nuevo, más cerca del celular.'); return; }
          enviar(texto);
        } catch (e) { libre(); aviso('No se pudo entender. Escribe tu pregunta.'); }
      };
      ui.micAI = { parar: terminar, cancelar() { fin = true; ui.micAI = null; if (g) g.detener().catch(() => {}); } };
      W.grabar().then(x => {
        if (!ui.micAI) { x.detener().catch(() => {}); return; }       // se cerró antes de empezar
        g = x; marcar(true); aviso('Te escucho… toca otra vez cuando termines');
        x.terminado.then(() => { if (!fin && ui.micAI) terminar(); }); // tope de 15 s
      }).catch(e => { libre(); aviso(e && e.name === 'NotAllowedError' ? 'Permite el micrófono para hablarme (o escribe tu pregunta).' : 'No se pudo usar el micrófono.'); });
      return;
    }
    if (!SR) return;
    const r = new SR(); r.lang = 'es-PE'; r.interimResults = false; r.maxAlternatives = 1; r.continuous = false;
    let texto = '';
    ui.micAI = { parar() { try { r.stop(); } catch (e) { /* ya terminó */ } }, cancelar() { ui.micAI = null; try { r.abort(); } catch (e) { /* ya terminó */ } } };
    r.onstart = () => { marcar(true); aviso('Te escucho… haz tu pregunta'); };
    r.onresult = e => { texto = e.results[0][0].transcript; };
    r.onerror = e => {
      texto = '';
      aviso(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Permite el micrófono para hablarme (o escribe tu pregunta).'
        : e.error === 'no-speech' ? 'No te escuché. Intenta de nuevo.' : e.error === 'network' ? 'Sin internet no se puede usar la voz. Escribe tu pregunta.' : 'No se pudo escuchar. Intenta de nuevo.');
    };
    r.onend = () => { const t = texto.trim(); libre(); if (t) enviar(t); };
    try { r.start(); } catch (e) { libre(); aviso('No se pudo usar el micrófono.'); }
  }

  // "Si vendo 3 galletas a 1 sol y me cuesta 2 soles, ¿cuánto gano?" — lo calcula el código, en céntimos; nunca se adivina.
  function respuestaCalculo(c) {
    const A = window.CaseritoAsistente;
    if (c.faltan.length) {
      const que = c.faltan.length === 2 ? 'a cuánto lo vendes y cuánto te cuesta' : c.faltan[0] === 'precio' ? 'a cuánto lo vendes' : 'cuánto te cuesta';
      return `Para calcularlo me falta saber ${que}. Dímelo así: <i>vendo 10 galletas a 1 sol y me cuestan 60 céntimos, ¿cuánto gano?</i>`;
    }
    const g = A.calcularGanancia(c), n = c.cantidad, uno = n === 1;
    const cuando = uno ? 'por una unidad' : `para ${n} unidades`;
    const linea = g.ganancia >= 0
      ? `<b>Ganas ${money(g.ganancia)}</b>${uno ? '' : ` (${money(g.gananciaUnidad)} por cada una)`}, el ${pct(g.margen)} de lo que cobras`
      : `<b>Pierdes ${money(-g.ganancia)}</b>${uno ? '' : ` (${money(-g.gananciaUnidad)} por cada una)`}`;
    let r = `Calculé ${cuando}, cobrando ${money(c.precio)} y con un costo de ${money(c.costo)} por cada una:\n• Vendes: ${money(g.ventas)}\n• Te cuestan: ${money(g.costos)}\n• ${linea}`;
    r += g.ganancia < 0
      ? `\n\nPara no perder, cóbrala a ${money(g.precioEmpate)} o más. Para ganar 25% sobre lo que te cuesta, a ${money(g.precioSugerido)}.`
      : `\n\nPara ganar 25% sobre lo que te cuesta, cóbrala a ${money(g.precioSugerido)}.`;
    if (g.siCostoEsTotal !== null) r += `\n\nSi los ${money(c.costo)} fueran lo que te costaron las ${n} juntas, ganarías ${money(g.siCostoEsTotal)}.`;
    if (!c.cantidadDicha) r += `\n\nComo no dijiste cuántas vendes, calculé una sola.`;
    return r;
  }
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const NO_ENTENDI = 'No te entendí bien, y prefiero no adivinar. Por ahora puedo responder sobre las ventas de hoy, lo más y lo menos vendido, qué reponer, tu ganancia (hoy, ayer, la semana o el mes), horas pico, fiados y formas de pago.\n\nTambién calculo ganancias: <i>vendo 10 galletas a 1 sol y me cuestan 60 céntimos, ¿cuánto gano?</i>';
  function respuestaCharla(tipo) {
    const nombre = S.ownerName ? ', ' + esc(S.ownerName) : '';
    return {
      saludo: `¡Hola${nombre}! ¿Qué quieres saber de tu bodega? Puedes preguntarme cuánto vendiste hoy, qué reponer o quién te debe.`,
      gracias: `¡De nada${nombre}! Aquí estoy cuando me necesites.`,
      despedida: `¡Hasta luego${nombre}! Que te vaya bien en las ventas.`,
      capacidades: 'Reviso tus datos y te digo:\n• cuánto vendiste y ganaste\n• qué se vende más y qué menos\n• qué reponer\n• quién te debe\n• a qué hora y cómo te pagan\n\nTambién te saco la cuenta de una venta.',
    }[tipo];
  }
  // Respuesta con las reglas de la app; null si no entienden (ahí puede ayudar la IA)
  function answer(q) {
    const tipo = window.CaseritoAsistente.charla(q);
    if (tipo) return respuestaCharla(tipo);
    const calc = window.CaseritoAsistente.entenderCalculo(q);
    if (calc) return respuestaCalculo(calc);
    const orden = window.CaseritoAsistente.entenderReglas(q);
    return orden ? responder(orden, q) : null;
  }
  // Calcula la respuesta de una orden (responder()) con los datos del celular
  // Respuestas fáciles de leer: título, una fila por dato (nombre y cifra en negrita) y un consejo al final
  const rTitulo = t => `<b class="r-t">${t}</b>`;
  const rFilas = l => `<div class="r-lista">${l.map(([n, v, nota]) => `<div class="r-fila"><span class="r-n">${n}${nota ? `<small>${nota}</small>` : ''}</span><span class="r-v num">${v}</span></div>`).join('')}</div>`;
  const rNota = t => `<div class="r-p">${t}</div>`;
  // Qué pedir para una semana, según las ventas de los últimos 14 días. Lo usan las reglas y la IA.
  function sugerirPedido() {
    const ult14 = salesBetween(Date.now() - 14 * DAY, Date.now() + DAY), st = productStats(ult14);
    // Una bodega con 3 días de uso se promedia entre 3, no entre 14
    const primera = Math.min(...S.sales.map(x => x.ts)), dias = Math.min(14, Math.max(1, Math.ceil((Date.now() - primera) / DAY)));
    const rows = lowStock().map(p => { const perDay = st.find(x => x.p.id === p.id).qty / dias;
      const sug = Math.max(p.min * 2 - p.stock, Math.ceil(perDay * 7) - p.stock, 1); return { p, sug, cost: sug * p.cost }; });
    return { rows, dias, hayVentas: ult14.length > 0, total: rows.reduce((a, r) => a + r.cost, 0) };
  }
  function responder(orden, q) {
    const t = norm(q);
    const last30 = salesBetween(Date.now() - 30 * DAY, Date.now() + DAY);
    const week = salesBetween(dayStart() - 6 * DAY, dayStart() + DAY);
    const onlySoda = /gaseosa|inca|coca|sprite|pepsi|7 ?up|fanta/.test(t);
    const filt = x => !onlySoda || x.p.cat === 'Gaseosas';
    const SIN_VENTAS = 'Todavía no tengo ventas suficientes para responder eso. Anota tus ventas en Vender y vuelve a preguntarme.';
    if (['menos_vendido', 'mas_vendido', 'horas_fuertes', 'formas_pago'].includes(orden) &&
        !(orden === 'mas_vendido' ? week : last30).length) return SIN_VENTAS;
    if (orden === 'reponer' && !S.products.length) return 'Todavía no tienes productos en tu lista. Agrégalos en Inventario.';
    if (orden === 'menos_vendido') {
      const b = productStats(last30).filter(filt).sort((a, b) => a.total - b.total).slice(0, 4);
      return rTitulo('Lo que menos se vende (últimos 30 días)') + rFilas(b.map(x => [esc(fullName(x.p)), money(x.total), `${x.qty} vendidos`])) + rNota('Ponlos <b>más a la vista</b> o arma un combo con algo que se venda bien.');
    }
    if (orden === 'mas_vendido') {
      const top = productStats(week).filter(filt).sort((a, b) => b.total - a.total).slice(0, 5);
      return rTitulo(`Lo más vendido esta semana${onlySoda ? ' en gaseosas' : ''}`) + rFilas(top.map((x, i) => [`${i + 1}. ${esc(fullName(x.p))}`, money(x.total), `${x.qty} vendidos`])) + rNota('<b>Que no te falten.</b>');
    }
    if (orden === 'reponer') {
      const { rows, dias, hayVentas, total } = sugerirPedido();
      if (!rows.length) return 'Todo tu inventario está por encima del mínimo.';
      return rTitulo(`${rows.length === 1 ? '1 producto' : rows.length + ' productos'} por acabarse`) +
        rFilas(rows.map(r => [esc(fullName(r.p)), `Pide ${r.sug}<small class="r-rec">RECOMENDACIÓN</small>`, r.p.stock > 0 ? `<b class="r-poco">Quedan ${r.p.stock}</b>` : '<b class="r-nada">Agotado</b>'])) +
        rNota(`${hayVentas ? `Es lo que sugiero para <b>una semana</b>, según tus ventas de ${dias === 1 ? 'hoy' : `los últimos ${dias} días`}.` : 'Es para pasar el mínimo: todavía no tengo ventas para calcular mejor.'} Te costaría unos <b>${money(total)}</b>.`);
    }
    if (orden === 'ganancia') {
      if (window.CaseritoAsistente.periodoNoSoportado(q)) return 'Todavía solo sé calcular hoy, ayer, los últimos 7 días y este mes.';
      const per = window.CaseritoAsistente.periodo(q), hoy = dayStart();
      const [a, b] = { hoy: [hoy, hoy + DAY], ayer: [hoy - DAY, hoy], semana: [hoy - 6 * DAY, hoy + DAY], mes: [monthStart(), Date.now() + DAY] }[per];
      const cuando = { hoy: 'Hoy llevas', ayer: 'Ayer tuviste', semana: 'En los últimos 7 días tuviste', mes: `En ${MONTHS[new Date().getMonth()]} llevas` }[per];
      const m = summarize(salesBetween(a, b)); const g = expensesBetween(a, b);
      return rTitulo(cuando) + rFilas([['Ventas', money(m.total)], ['Ganancia de productos', money(m.profit), `${pct(m.profit / (m.total || 1))} de lo vendido`], ['Gastos anotados', money(g)],
        ['<b>Ganancia neta</b>', `<span class="${m.profit - g < 0 ? 'down' : 'up'}">${money(m.profit - g)}</span>`, 'después de gastos']]) + (per === 'mes' ? rNota('Puedes repartirla en <b>Calcular → Repartir</b>.') : '');
    }
    if (orden === 'ventas_hoy') { const d = summarize(salesBetween(dayStart(), dayStart() + DAY)); return rTitulo('Hoy llevas') + rFilas([['Ventas', money(d.total), `${d.count} ventas`], ['Ganancia', `<span class="up">${money(d.profit)}</span>`]]); }
    if (orden === 'horas_fuertes') {
      const h = Array(24).fill(0); last30.forEach(s => { h[new Date(s.ts).getHours()] += s.total; });
      const order = h.map((v, i) => [i, v]).sort((a, b) => b[1] - a[1]).slice(0, 3);
      return rTitulo('Tus horas fuertes (últimos 30 días)') + rFilas(order.filter(([, v]) => v > 0).map(([i, v]) => [`<b>${i}:00 a ${i + 1}:00</b>`, money(v)])) + rNota('Ten <b>todo surtido</b> antes de esas horas.');
    }
    if (orden === 'fiados') {
      const byC = {}; pendingFiado().forEach(s => { const c = s.customer || 'Sin nombre'; byC[c] = (byC[c] || 0) + s.total; });
      const e = Object.entries(byC).sort((a, b) => b[1] - a[1]);
      return e.length ? rTitulo(`Te deben ${money(e.reduce((a, x) => a + x[1], 0))} en total`) + rFilas(e.map(([c, v]) => [esc(c), money(v)])) : 'Nadie te debe nada.';
    }
    if (orden === 'formas_pago') {
      const by = {}; let tot = 0; last30.forEach(s => { by[s.method] = (by[s.method] || 0) + s.total; tot += s.total; });
      return rTitulo('Así te pagaron (últimos 30 días)') + rFilas(Object.keys(METHODS).map(k => [METHODS[k].n, money(by[k] || 0), pct((by[k] || 0) / (tot || 1))]));
    }
    if (orden === 'consejos') return !insights().length ? 'Todavía no tengo datos para aconsejarte. Anota tus ventas y vuelve a preguntarme.' : rTitulo('Consejos para hoy') + insights().map(x => rNota(x)).join('');
    return NO_ENTENDI;
  }
  function insights() {
    const out = [];
    const low = lowStock();
    if (low.length) out.push(`<b>${esc(fullName(low[0]))}</b> está por acabarse (quedan ${low[0].stock}).${low.length > 1 ? ` Hay ${low.length - 1} productos más con poco stock.` : ''}`);
    const st = productStats(salesBetween(Date.now() - 30 * DAY, Date.now() + DAY));
    const best = [...st].sort((a, b) => b.profit - a.profit)[0];
    if (best && best.profit > 0) out.push(`Tu producto que más ganancia deja este mes es <b>${esc(fullName(best.p))}</b>: <b>${money(best.profit)}</b>.`);
    const thin = S.products.filter(p => p.price && (p.price - p.cost) / p.price < 0.15);
    if (thin.length) out.push(`${thin.length} productos te dejan <b>muy poca ganancia</b> (por ejemplo <b>${esc(fullName(thin[0]))}</b>). Revisa si puedes subir unos céntimos.`);
    const fi = pendingFiado().reduce((s, x) => s + x.total, 0);
    if (fi > 50) out.push(`Tienes <b>${money(fi)}</b> en fiados por cobrar.`);
    return out;
  }

  // ---------- Ayuda y ajustes ----------
  function openHelp() {
    sheet('¿Cómo uso Caserito?', `
      <ol class="help-list">
        <li><b>Vender:</b> toca los productos y luego <i>Cobrar</i>. Elige efectivo, Yape, Plin o fiado. Te calcula el vuelto.</li>
        <li><b>Inventario:</b> tus productos ordenados por categoría y marca. Con <i>Producto nuevo</i> agregas algo que todavía no vendes; con <i>Llegó mercadería</i> sumas unidades de lo que ya tienes. Con <i>Editar lista</i> quitas las que no vendes.</li>
        <li><b>Inicio:</b> <i>Resumen</i> muestra lo importante del día; <i>Reportes</i> tiene gráficos, lo más y menos vendido, entradas y salidas.</li>
        <li><b>Ocultar montos:</b> toca el ojo junto a las ventas de hoy si hay gente mirando.</li>
        <li><b>Calcular:</b> calculadora, precio sugerido y reparto de ganancias. El % se calcula sobre el número anterior: 50 + 10% = 55.</li>
        <li><b>Campanita:</b> los pagos de Yape y Plin que avisó tu celular, con nombre y monto (solo en la app de Android).</li>
        <li><b>¿Te equivocaste?</b> Casi todo se puede <i>Deshacer</i> desde el aviso de abajo (o en la pantalla de venta registrada), o anular una venta tocándola.</li>
      </ol>
      <p class="muted small">Tus datos se guardan solo en este celular.</p>`);
  }
  // ---------- Aviso de pagos Yape/Plin (docs/specs/aviso-pagos.md) ----------
  // Solo existe en la app Android: la parte nativa lee la notificación y habla, aun con Caserito cerrado.
  async function openAvisoPagos() {
    const P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Pagos;
    if (!P) {
      sheet('Avisar pagos', `<div class="empty"><span class="circ">${ic('phone')}</span>Esto solo funciona en la <b>app de Android</b> (APK).<br>La página web y el iPhone no pueden leer los avisos de Yape.</div>`);
      return;
    }
    const pintar = e => {
      const listo = e.activado && e.permiso;
      sheet('Avisar pagos', `
        <div class="alert-row" style="cursor:default"><span class="ai ${listo ? 'brand' : 'warn'}">${ic(listo ? 'check' : 'help', 'sm')}</span><span class="t"><b>${listo ? 'Activado' : e.activado ? 'Falta el permiso de Android' : 'Desactivado'}</b><span>${listo ? 'Cuando te yapeen, el celular lo dirá en voz alta. Ej.: “Giancarlo te yapeó 20 soles”.' : 'El celular puede decir en voz alta quién te pagó y cuánto.'}</span></span></div>
        <button id="avOn" class="btn ${e.activado ? 'light' : ''} block">${e.activado ? 'Desactivar' : 'Activar avisos'}</button>
        ${e.activado && !e.permiso ? `<div class="spacer"></div><button id="avPer" class="btn block">Dar permiso en Android</button>
          <p class="small muted">En la lista, activa <b>Caserito: avisar pagos</b>. Si Android dice “ajuste restringido”: Ajustes del celular → Apps → Caserito → menú ⋮ → <b>Permitir ajustes restringidos</b>, y vuelve a intentarlo.</p>` : ''}
        <div class="spacer"></div>
        <button id="avProbar" class="btn ghost block">Probar la voz</button>
        <div class="spacer"></div>
        <button class="btn light block" data-action="cuadre">${ic('check', 'sm')} Cuadre de Yape y Plin del día</button>
        ${(e.pagos || []).length ? `<div class="sec-title"><h3>Últimos pagos avisados</h3></div><div class="list">${e.pagos.map(p => `<div class="li"><div class="main"><div class="name">${esc(p.nombre)}</div><div class="meta">${esc(p.billetera)} · ${dateStr(p.ts)} ${timeStr(p.ts)}${p.codigo ? ' · código ' + esc(p.codigo) : ''}</div></div><div class="end num">${money(p.monto)}</div></div>`).join('')}</div>` : ''}
        ${(e.dudosos || []).length ? `<div class="sec-title"><h3>Avisos que no entendí (no se anunciaron)</h3></div><div class="list">${e.dudosos.slice(0, 5).map(d => `<div class="li"><div class="main"><div class="meta">${dateStr(d.ts)} ${timeStr(d.ts)}</div><div class="small">${esc(d.texto)}</div></div></div>`).join('')}</div>` : ''}
        <p class="small muted" style="margin-top:14px">Caserito solo lee los avisos de Yape y de BBVA (Plin); ignora los demás. Se guardan en tu celular y no se envían a ningún lado. El aviso ayuda, pero ante cualquier duda <b>revisa el movimiento en tu Yape</b>.</p>`, () => {
        $('#avOn').onclick = async () => {
          const nuevo = await P.activar({ activado: !e.activado });
          pintar(nuevo);
          toast(nuevo.activado ? 'Avisos activados' : 'Avisos desactivados', async () => pintar(await P.activar({ activado: e.activado })));
        };
        const per = $('#avPer'); if (per) per.onclick = () => P.pedirPermiso();
        $('#avProbar').onclick = () => P.probar();
        // Al volver de los ajustes de Android se actualiza el estado
        const volver = async () => { if (!document.hidden) pintar(await P.estado()); };
        document.addEventListener('visibilitychange', volver);
        alCerrarHoja = () => document.removeEventListener('visibilitychange', volver);
      });
    };
    pintar(await P.estado());
  }

  // ---------- Campanita: pagos de Yape/Plin que avisó el celular ----------
  const PAGOS_VISTOS = 'caserito_pagos_vistos';     // hora del último pago ya mirado
  const pluginPagos = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Pagos;
  // El aviso dice por qué app llegó la plata, no el banco de quien paga
  const origenPago = p => (p.billetera === 'Plin' ? 'Plin · BBVA' : esc(p.billetera));
  const filaPagoRecibido = p => `<div class="li"><span class="circ pago-${p.billetera === 'Plin' ? 'plin' : 'yape'}">${ic('phone', 'sm')}</span><div class="main"><div class="name">${esc(p.nombre)}</div><div class="meta">${origenPago(p)} · ${timeStr(p.ts)}</div></div><div class="end num pago-monto">${money(p.monto)}</div></div>`;
  let ultimoPago = null;                            // el más nuevo que ya se conoce en esta sesión
  async function revisarPagos() {
    const P = pluginPagos(); if (!P || document.hidden) return;
    let e; try { e = await P.estado(); } catch (x) { return; }
    const pagos = e.pagos || [], vistos = +localStorage.getItem(PAGOS_VISTOS) || 0;
    const n = pagos.filter(p => p.ts > vistos).length, c = $('#bellN');
    c.hidden = !n; c.textContent = n > 9 ? '9+' : n;
    $('#bell').setAttribute('aria-label', n ? `Pagos recibidos: ${n} sin ver` : 'Pagos recibidos');
    const nuevo = pagos[0];
    // Solo si acaba de llegar: uno viejo podría confundirse con el del cliente que está al frente.
    // No se tapa un aviso con "Deshacer": la campanita ya marca el pago
    if (nuevo && ultimoPago !== null && nuevo.ts > ultimoPago && Date.now() - nuevo.ts < 6e4 && $('#toast').hidden) toast(`Aviso de ${origenPago(nuevo)}, ${timeStr(nuevo.ts)}: <b>${esc(nuevo.nombre)}</b>${S.hideAmounts ? '' : `, <b>${money(nuevo.monto)}</b>`}`, null, null, 6000);
    ultimoPago = nuevo ? Math.max(nuevo.ts, ultimoPago || 0) : ultimoPago || 0;
  }
  async function openPagos() {
    const P = pluginPagos();
    if (!P) {
      const t = Date.now();
      return sheet('Pagos recibidos', `<div class="empty"><span class="circ">${ic('bell')}</span>Los pagos de Yape y Plin se ven aquí en la <b>app de Android</b>.<br>La página web no puede leer esos avisos.</div>
        ${S.demo ? `<div class="sec-title"><h3>Así se verá (ejemplo, no son pagos reales)</h3></div><div class="list">${[{ ts: t, billetera: 'Yape', nombre: 'Giancarlo Q.', monto: 20 }, { ts: t - 9e5, billetera: 'Plin', nombre: 'Rosa M.', monto: 7.5 }].map(filaPagoRecibido).join('')}</div>` : ''}`);
    }
    let e; try { e = await P.estado(); } catch (x) { return toast('No se pudieron leer los avisos de pago. Intenta de nuevo.'); }
    const pagos = e.pagos || [];
    if (pagos[0]) localStorage.setItem(PAGOS_VISTOS, String(pagos[0].ts));
    const dias = {}; pagos.forEach(p => { const d = dayStart(new Date(p.ts)); (dias[d] = dias[d] || []).push(p); });
    const nombreDia = d => (d === dayStart() ? 'Hoy' : d === dayStart(new Date(Date.now() - DAY)) ? 'Ayer' : dateStr(d));
    sheet('Pagos recibidos', `
      ${e.activado && e.permiso ? '' : `<div class="alert-row" style="cursor:default"><span class="ai warn">${ic('help', 'sm')}</span><span class="t"><b>Los avisos no están activos</b><span>Actívalos para ver aquí quién te pagó y cuánto.</span></span></div><button class="btn block" data-action="aviso-pagos">Activar avisos</button>`}
      ${pagos.length ? Object.keys(dias).sort((a, b) => b - a).map(d => `<div class="sec-title"><h3>${nombreDia(+d)}</h3><b class="num">${money(dias[d].reduce((s, p) => s + p.monto, 0))}</b></div><div class="list">${dias[d].slice(0, 40).map(filaPagoRecibido).join('')}</div>${dias[d].length > 40 ? `<p class="small muted">y ${dias[d].length - 40} pagos más de ese día, ya sumados arriba.</p>` : ''}`).join('') : '<div class="empty">Todavía no hay avisos de pago.</div>'}
      <div class="spacer"></div><button class="btn light block" data-action="cuadre">${ic('check', 'sm')} Comparar con mis ventas</button>
      <p class="small muted">Ante la duda, revisa el movimiento en tu Yape o en tu banco.</p>`);
    revisarPagos();
  }

  // ---------- Cuadre del día: ventas anotadas como Yape/Plin contra los avisos que llegaron ----------
  // atras: 0 = hoy, 1 = ayer
  async function openCuadre(atras = 0) {
    const P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Pagos;
    if (!P) return openAvisoPagos();
    const e = await P.estado();
    try { await recargar(); } catch (err) { return avisarError(err); }
    const desde = dayStart() - atras * DAY;
    const r = window.CaseritoCuadre.cuadrar(S.sales, e.pagos || [], { desde, hasta: desde + DAY, vigiladoDesde: e.desde || 0 });
    const filaVenta = v => `<button class="li" data-action="sale-detail" data-v="${v.id}"><div class="main"><div class="name">Venta de las ${timeStr(v.ts)}</div><div class="meta">Anotada como ${METHODS[v.method].n}</div></div><div class="end num">${money(v.total)}</div></button>`;
    const filaPago = p => `<div class="li"><div class="main"><div class="name">${esc(p.nombre)}</div><div class="meta">${esc(p.billetera)} · ${timeStr(p.ts)}</div></div><div class="end num">${money(p.monto)}</div></div>`;
    const grupo = (titulo, ayuda, filas) => filas.length ? `<div class="sec-title"><h3>${titulo} (${filas.length})</h3></div>${ayuda ? `<div class="small muted">${ayuda}</div>` : ''}<div class="list">${filas.join('')}</div>` : '';
    const nada = !r.ok.length && !r.sinPago.length && !r.sinVenta.length && !r.sinComprobar.length;
    const dudosos = (e.dudosos || []).filter(d => d.ts >= desde && d.ts < desde + DAY).length;
    sheet('Cuadre de Yape y Plin', `
      <div class="chips">${['Hoy', 'Ayer'].map((t, i) => `<button class="chip ${atras === i ? 'on' : ''}" data-action="cuadre" data-v="${i}">${t}</button>`).join('')}</div>
      ${e.activado && e.permiso ? '' : `<div class="alert-row" style="cursor:default"><span class="ai warn">${ic('help', 'sm')}</span><span class="t"><b>Los avisos no están activos</b><span>Sin ellos no llegan pagos nuevos al cuadre.</span></span></div>
        <button class="btn block" data-action="aviso-pagos">Revisar avisos</button>`}
      <div class="result-box"><div class="rb-row"><span>Anotado como Yape/Plin</span><b class="num">${money(r.totales.anotado)}</b></div>
        <div class="rb-row"><span>Avisos que llegaron</span><b class="num">${money(r.totales.llegado)}</b></div>
        <div class="rb-row"><span>Ventas confirmadas</span><b class="num up">${money(r.totales.confirmado)}</b></div></div>
      ${nada ? '<div class="empty">No hay ventas ni pagos por Yape o Plin ese día.</div>' : ''}
      ${!nada && !r.sinPago.length && !r.sinVenta.length && !r.sinComprobar.length ? `<div class="empty"><span class="circ in">${ic('check')}</span>Todo cuadra</div>` : ''}
      ${grupo('Ventas sin aviso de pago', 'Revisa en tu Yape o Plin si la plata llegó.', r.sinPago.map(filaVenta))}
      ${grupo('Pagos sin venta anotada', 'Puede ser una venta que faltó anotar, el pago de un fiado o algo personal.', r.sinVenta.map(filaPago))}
      ${grupo('Confirmadas', '', r.ok.map(x => `<div class="li"><div class="main"><div class="name">${esc(x.pago.nombre)}</div><div class="meta">${esc(x.pago.billetera)} · venta de las ${timeStr(x.venta.ts)}</div></div><div class="end num up">${money(x.venta.total)}</div></div>`))}
      ${grupo('Sin comprobar', 'Son de antes de activar los avisos.', r.sinComprobar.map(filaVenta))}
      <p class="small muted" style="margin-top:14px">Es una ayuda, no un estado de cuenta: si el celular cerró Caserito, quitaste el permiso o el Plin es de un banco distinto de BBVA, el aviso no se registra.${dudosos ? ` Ese día hubo ${dudosos} aviso(s) que no entendí.` : ''}</p>`);
  }

  function openSettings() {
    sheet('Ajustes', `
      <div class="field"><label for="stO">Tu nombre</label><input id="stO" class="input" value="${esc(S.ownerName || '')}" placeholder="Para saludarte" autocomplete="given-name"></div>
      <div class="field"><label for="stN">Nombre de tu bodega</label><input id="stN" class="input" value="${esc(S.shopName)}"></div>
      <button id="stSave" class="btn block">Guardar</button>
      <div class="field"><label id="stTemaT">Apariencia (solo en este celular)</label>
        <div class="seg" role="radiogroup" aria-labelledby="stTemaT">${[['claro', 'Claro'], ['oscuro', 'Oscuro'], ['auto', 'Automático']].map(([v, t]) => { const on = window.CaseritoTema.preferencia() === v; return `<button type="button" role="radio" aria-checked="${on}" class="${on ? 'on' : ''}" data-modo="${v}">${t}</button>`; }).join('')}</div></div>
      <details class="field"><summary>Asistente con IA</summary>
        <p class="small muted">Conversa contigo usando los datos de tu app y busca en internet si se lo pides. Necesita internet.</p>
        <div class="field"><label for="stIaU">Dirección del servidor</label><input id="stIaU" class="input" type="url" inputmode="url" autocomplete="off" value="${esc(window.CaseritoIA.config().url)}" placeholder="https://…"></div>
        <div class="field"><label for="stIaC">Código de acceso</label><input id="stIaC" class="input" autocomplete="off" value="${esc(window.CaseritoIA.config().codigo)}"></div>
        <label class="ia-acepto"><input type="checkbox" id="stIaA" ${window.CaseritoIA.config().acepto ? 'checked' : ''}><span>Acepto que, al preguntar, se envíen fuera del Perú <b>mi pregunta y los datos de mi bodega que hagan falta</b> (ventas, productos, montos, gastos y notas). Los clientes registrados viajan como "Cliente 1", pero otros nombres que yo escriba sí se envían. Si busco en internet, la pregunta va a un buscador externo que puede usarla para mejorar su servicio.</span></label>
        <button id="stIaOk" class="btn light block">Guardar IA</button>
      </details>
      <div class="spacer"></div>
      <button class="btn light block" data-action="aviso-pagos">${ic('phone', 'sm')} Avisar pagos Yape/Plin en voz alta</button>
      <div class="spacer"></div>
      <button id="stExp" class="btn light block">${ic('download', 'sm')} Descargar copia de seguridad</button>
      ${S.demo ? '<div class="spacer"></div><button id="stReset" class="btn danger block">Restaurar datos de ejemplo</button>' : ''}
      <div class="spacer"></div>
      <button id="stEmpty" class="btn danger block">Empezar desde cero (borrar todo)</button>
      <p class="muted small">Caserito · <a href="img/productos/CREDITOS.md" target="_blank" rel="noopener">créditos de fotos</a></p>`, () => {
      $('#stSave').onclick = () => unaVez('ajustes', async () => {
        const shopName = $('#stN').value.trim();
        if (!await guardar(d => d.guardarAjustes({ shopName: shopName || undefined, ownerName: $('#stO').value.trim() }))) return;
        closeSheet(); render(); toast('Guardado');
      });
      $('#stIaOk').onclick = () => {
        if ($('#stIaU').value.trim() && !$('#stIaA').checked) toast('Para usar la IA, marca la casilla de aceptación');
        if (!window.CaseritoIA.guardar($('#stIaU').value, $('#stIaC').value, $('#stIaA').checked)) return toast('La dirección debe empezar con https://');
        if ($('#stIaU').value.trim() && !$('#stIaA').checked) return;
        closeSheet(); render(); toast(window.CaseritoIA.activa() ? 'IA activada' : 'IA apagada');
      };
      document.querySelectorAll('button[data-modo]').forEach(b => b.onclick = () => {
        window.CaseritoTema.guardar(b.dataset.modo);
        document.querySelectorAll('button[data-modo]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); });
      });
      $('#stExp').onclick = async () => {
        let copia;
        try { copia = await datos.exportarDatos(); } catch (e) { return avisarError(e); }
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(copia, null, 1)], { type: 'application/json' })); a.download = 'caserito-respaldo.json'; a.click();
      };
      // Se guarda en memoria lo que había, para poder volver atrás unos segundos
      const reiniciar = (escritura, aviso) => unaVez('reiniciar', async () => {
        let antes;
        try { antes = await datos.exportarDatos(); } catch (e) { return avisarError(e); }
        if (!await guardar(escritura)) return;
        const limpiar = () => { ui.chat = []; ui.cart = {}; };
        closeSheet(); limpiar(); render();
        toast(aviso, deshacer(d => d.restaurarCopia(antes), () => { limpiar(); render(); toast('Recuperado'); }), null, 20000);
      });
      const loQueHay = () => `${S.products.length} productos, ${S.sales.filter(s => !s.voided).length} ventas y ${pendingFiado().length} fiados por cobrar`;
      if ($('#stReset')) $('#stReset').onclick = () => { if (confirm(`Se reemplazarán ${loQueHay()} por datos de ejemplo. ¿Continuar?`)) reiniciar(d => d.restaurarDemo(), 'Datos de ejemplo restaurados'); };
      $('#stEmpty').onclick = () => { if (confirm(`Vas a borrar TODO: ${loQueHay()}, y tus gastos. Conviene descargar antes la copia de seguridad. ¿Borrar?`)) reiniciar(d => d.empezarDeCero(), 'Listo. Empieza agregando tus productos.'); };
    });
  }

  // El primer pintado espera a que los datos estén cargados
  const BIENVENIDA = 'caserito_bienvenida';   // queda hasta que el vendedor elija cómo empezar
  async function iniciar() {
    if (!localStorage.getItem(window.CaseritoDatos.CLAVE)) localStorage.setItem(BIENVENIDA, '1');
    datos = window.CaseritoDatos.crearDatos();
    await recargar();
  }
  function bienvenida() {
    const v = document.createElement('div');
    v.id = 'bienvenida'; v.className = 'bienvenida';
    v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-labelledby', 'bvT');
    v.innerHTML = `
      <img src="icon.svg" alt="" width="72" height="72">
      <h1 id="bvT">¡Bienvenido a Caserito!</h1>
      <p class="muted">Anota tus ventas, tu mercadería y tus fiados desde el celular.</p>
      <div class="field"><label for="bvN">Tu nombre</label><input id="bvN" class="input" autocomplete="given-name" placeholder="Para saludarte"></div>
      <div class="field"><label for="bvB">Nombre de tu bodega</label><input id="bvB" class="input" placeholder="Ej. Bodega Don José"></div>
      <button id="bvMia" class="btn block">Empezar con mi bodega</button>
      <button id="bvDemo" class="btn light block">Probar primero con datos de ejemplo</button>`;
    document.querySelector('.phone').appendChild(v);
    const listo = () => { localStorage.removeItem(BIENVENIDA); v.remove(); };
    $('#bvDemo').onclick = listo;
    // Si ya se eligió en otra pestaña, aquí no se borra nada: solo se quita la pantalla
    window.addEventListener('storage', () => { if (!localStorage.getItem(BIENVENIDA)) v.remove(); });
    $('#bvMia').onclick = () => unaVez('bienvenida', async () => {
      if (!localStorage.getItem(BIENVENIDA)) return v.remove();
      const shopName = $('#bvB').value.trim() || 'Mi bodega', ownerName = $('#bvN').value.trim();
      if (!await guardar(d => d.empezarDeCero()) || !await guardar(d => d.guardarAjustes({ shopName, ownerName }))) return;
      listo(); render(); toast('Listo. Agrega tu primer producto en Inventario.', null, null, 6000);
    });
  }
  iniciar().then(() => { render(); revisarPagos(); setInterval(revisarPagos, 10000); document.addEventListener('visibilitychange', revisarPagos); if (localStorage.getItem(BIENVENIDA)) bienvenida(); }, e => {
    const conocido = e && e.name === 'ErrorDatos';
    if (!conocido) console.error(e);
    view.innerHTML = `<div class="empty" role="alert"><span class="circ">${ic('alert')}</span>${esc(conocido ? e.message : 'No se pudieron abrir tus datos. Cierra la app y vuelve a entrar.')}</div>`;
  });
  // Lo que se guarde en otra pestaña (o al volver atrás en el navegador) se vuelve a leer
  const alDia = async () => {
    if (!S) return;
    try { await recargar(); } catch (e) { return avisarError(e); }
    // Calcular y Asistente leen los datos al usarse; repintarlos borraría lo que se está escribiendo
    if (ui.tab !== 'calcular' && ui.tab !== 'ia') render();
  };
  window.addEventListener('storage', e => { if (e.key === null || e.key === window.CaseritoDatos.CLAVE) alDia(); });
  window.addEventListener('pageshow', e => { if (e.persisted) alDia(); });
  // En el APK los archivos ya viajan dentro de la app: el service worker solo hace falta en la web
  const enApk = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  if (!enApk && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
