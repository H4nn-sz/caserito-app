/* Caserito — prototipo. Todo vive en el navegador (localStorage). */
(function () {
  'use strict';
  const KEY = 'caserito_v1';
  const $ = (s, el = document) => el.querySelector(s);
  const view = $('#view');

  // ---------- Estado ----------
  let S = load();
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) {}
    return window.CASERITO_DEMO();
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
  save();

  const ui = {
    tab: 'inicio', range: '30', chartMetric: 'ventas', posCat: 'Todas', posQuery: '', cart: {},
    invFilter: 'Todos', invQuery: '', calcMode: 'calc', chat: [],
  };

  // ---------- Utilidades ----------
  const fmt = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2 });
  const money = v => fmt.format(v || 0).replace('PEN', 'S/').replace(/ /g, ' ');
  const money0 = v => 'S/ ' + Math.round(v || 0).toLocaleString('es-PE');
  const pct = v => (isFinite(v) ? (v * 100).toFixed(1) : '0.0') + '%';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const prod = id => S.products.find(p => p.id === id);
  const dayStart = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const DAY = 86400000;
  const monthStart = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const MONTHS = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const timeStr = ts => new Date(ts).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  const dateStr = ts => new Date(ts).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
  const METHODS = { efectivo: ['💵', 'Efectivo'], yape: ['🟣', 'Yape'], plin: ['🔵', 'Plin'], fiado: ['📒', 'Fiado'] };

  function salesBetween(a, b) { return S.sales.filter(s => s.ts >= a && s.ts < b); }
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
  const lowStock = () => S.products.filter(p => p.stock <= p.min).sort((a, b) => a.stock / a.min - b.stock / b.min);
  const pendingFiado = () => S.sales.filter(s => s.method === 'fiado' && !s.paid);
  function rangeBounds() {
    const end = dayStart() + DAY;
    if (ui.range === 'mes') return [monthStart(), end, 'este mes'];
    const n = +ui.range; return [end - n * DAY, end, `últimos ${n} días`];
  }
  function delta(cur, prev) {
    if (!prev) return '';
    const d = (cur - prev) / prev;
    const cls = d >= 0 ? 'up' : 'down';
    return `<span class="${cls}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d * 100).toFixed(0)}%</span>`;
  }

  // ---------- Navegación ----------
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));
  function go(tab) {
    ui.tab = tab;
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    render(); view.scrollTop = 0; view.focus({ preventScroll: true });
  }
  function render() {
    $('#shopName').textContent = S.shopName;
    ({ inicio: renderHome, inventario: renderInventory, vender: renderPOS, calcular: renderCalc, ia: renderAI })[ui.tab]();
  }

  // ---------- Toast con deshacer ----------
  let toastTimer;
  function toast(msg, undo) {
    const t = $('#toast');
    t.innerHTML = `<span>${msg}</span>${undo ? '<button data-undo>Deshacer</button>' : ''}`;
    t.hidden = false;
    if (undo) t.querySelector('[data-undo]').onclick = () => { undo(); t.hidden = true; };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, undo ? 6000 : 2600);
  }

  // ---------- Bottom sheet ----------
  function sheet(title, html, onMount) {
    $('#sheetTitle').textContent = title;
    $('#sheetBody').innerHTML = html;
    $('#sheetWrap').hidden = false;
    if (onMount) onMount($('#sheetBody'));
    const f = $('#sheetBody').querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 50);
  }
  function closeSheet() { $('#sheetWrap').hidden = true; }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  // ---------- Delegación de acciones ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]'); if (!el) return;
    const a = el.dataset.action, v = el.dataset.v;
    const fn = ACTIONS[a]; if (fn) fn(v, el, e);
  });

  const ACTIONS = {
    'close-sheet': closeSheet,
    help: openHelp,
    settings: openSettings,
    mode: v => { S.mode = v; save(); renderHome(); },
    range: v => { ui.range = v; renderHome(); },
    metric: v => { ui.chartMetric = v; renderHome(); },
    goto: v => go(v),
    'new-expense': openExpense,
    'restock': v => openMove(v || null, 'in'),
    'fiados': openFiados,
    'pay-fiado': v => {
      const s = S.sales.find(x => x.id === v); if (!s) return;
      s.paid = true; save(); openFiados(); render();
      toast(`Cobrado ${money(s.total)} a ${esc(s.customer || 'cliente')}`, () => { s.paid = false; save(); openFiados(); render(); });
    },
    'low-stock': () => { ui.invFilter = 'Stock bajo'; go('inventario'); },
    'void-sale': v => voidSale(v),
    'sale-detail': v => openSaleDetail(v),
    // POS
    'pos-cat': v => { ui.posCat = v; renderPOS(); },
    'add': v => addToCart(v),
    'open-cart': openCart,
    'cart-inc': v => { addToCart(v, true); openCart(); },
    'cart-dec': v => { ui.cart[v]--; if (ui.cart[v] <= 0) delete ui.cart[v]; renderPOS(); Object.keys(ui.cart).length ? openCart() : closeSheet(); },
    'cart-clear': () => { ui.cart = {}; closeSheet(); renderPOS(); },
    'checkout': openCheckout,
    // Inventario
    'inv-filter': v => { ui.invFilter = v; renderInventory(); },
    'product': v => openProduct(v),
    'move-in': v => openMove(v, 'in'),
    'move-out': v => openMove(v, 'out'),
    'edit-product': v => openProductForm(v),
    'new-product': () => openProductForm(null),
    // Calculadora
    'calc-mode': v => { ui.calcMode = v; renderCalc(); },
    // IA
    'ask': v => askAI(v),
  };

  // =====================================================================
  // INICIO
  // =====================================================================
  function renderHome() {
    const mode = S.mode;
    view.innerHTML = `
      <div class="mode-row">
        <div><h1>${greeting()}</h1><div class="muted">${new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}</div></div>
      </div>
      <div class="seg" role="tablist" aria-label="Tipo de vista" style="margin-bottom:12px">
        <button role="tab" aria-selected="${mode === 'simple'}" class="${mode === 'simple' ? 'on' : ''}" data-action="mode" data-v="simple">Vista simple</button>
        <button role="tab" aria-selected="${mode === 'completo'}" class="${mode === 'completo' ? 'on' : ''}" data-action="mode" data-v="completo">Vista completa 📊</button>
      </div>
      <div id="homeBody"></div>`;
    if (mode === 'simple') renderSimple($('#homeBody')); else renderAdvanced($('#homeBody'));
  }
  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? '¡Buenos días! ☀️' : h < 19 ? '¡Buenas tardes! 👋' : '¡Buenas noches! 🌙';
  }

  function renderSimple(el) {
    const today = summarize(salesBetween(dayStart(), dayStart() + DAY));
    const yday = summarize(salesBetween(dayStart() - DAY, Date.now() - DAY));
    const month = summarize(salesBetween(dayStart() - 29 * DAY, dayStart() + DAY));
    const gastos = expensesBetween(dayStart() - 29 * DAY, dayStart() + DAY);
    const low = lowStock();
    const fiado = pendingFiado().reduce((s, x) => s + x.total, 0);
    const recent = [...S.sales].sort((a, b) => b.ts - a.ts).slice(0, 5);
    const tip = insights()[0];
    el.innerHTML = `
      <section class="hero" aria-label="Ventas de hoy">
        <div class="label">Vendiste hoy</div>
        <div class="big num">${money(today.total)}</div>
        <div class="sub">${today.count} ventas · ${yday.total ? delta(today.total, yday.total).replace(/class="(up|down)"/, '') + ' vs. ayer a esta hora' : ''}</div>
        <div class="split">
          <div><span class="small">Ganaste hoy</span><b class="num">${money(today.profit)}</b></div>
          <div><span class="small">Ganancia neta 30 días</span><b class="num">${money0(month.profit - gastos)}</b></div>
        </div>
      </section>
      <div class="quick">
        <button data-action="goto" data-v="vender"><span>🛒</span><span>Nueva venta</span></button>
        <button data-action="restock"><span>📥</span><span>Llegó mercadería</span></button>
        <button data-action="new-expense"><span>🧾</span><span>Anotar gasto</span></button>
      </div>
      <div class="grid2" style="margin-bottom:12px">
        <button class="tile" data-action="low-stock">
          <div class="t-label">Por acabarse</div>
          <div class="t-val">${low.length} <span class="small muted">productos</span></div>
          <div class="t-foot">${low.length ? '<span class="badge bad">⚠ Reponer pronto</span>' : '<span class="badge good">✓ Todo bien</span>'}</div>
        </button>
        <button class="tile" data-action="fiados">
          <div class="t-label">Te deben (fiado)</div>
          <div class="t-val num">${money0(fiado)}</div>
          <div class="t-foot"><span class="badge warn">📒 ${pendingFiado().length} cuentas</span></div>
        </button>
      </div>
      ${tip ? `<div class="insight"><span>💡</span><div>${tip}<br><button data-action="goto" data-v="ia">Pregúntale al asistente →</button></div></div>` : ''}
      <div class="card">
        <div class="row between"><h3>Últimas ventas</h3><button class="link" data-action="mode" data-v="completo">Ver más</button></div>
        <div class="list">${recent.map(saleRow).join('') || '<div class="empty">Aún no hay ventas</div>'}</div>
      </div>
      <p class="muted small" style="text-align:center">Ganancia neta = ganancia de las ventas − gastos anotados (alquiler, luz…).</p>`;
  }
  function saleRow(s) {
    const n = s.items.reduce((a, it) => a + it.qty, 0);
    const first = prod(s.items[0].pid);
    return `<button class="li" data-action="sale-detail" data-v="${s.id}">
      <div class="emoji">${METHODS[s.method][0]}</div>
      <div class="main"><div class="name">${esc(first ? first.name : 'Producto')}${s.items.length > 1 ? ` y ${s.items.length - 1} más` : ''}</div>
      <div class="meta">${dateStr(s.ts)} · ${timeStr(s.ts)} · ${n} und · ${METHODS[s.method][1]}${s.customer ? ' · ' + esc(s.customer) : ''}</div></div>
      <div class="end num">${money(s.total)}</div></button>`;
  }

  function renderAdvanced(el) {
    const [a, b, label] = rangeBounds();
    const len = b - a;
    const cur = salesBetween(a, b), prev = salesBetween(a - len, a);
    const sc = summarize(cur), sp = summarize(prev);
    const gastos = expensesBetween(a, b);
    const stats = productStats(cur);
    const sold = stats.filter(x => x.qty > 0);
    const top = [...stats].sort((x, y) => y.total - x.total).slice(0, 5);
    const bottom = [...stats].sort((x, y) => x.total - y.total).slice(0, 5);
    const invCost = S.products.reduce((s, p) => s + p.stock * p.cost, 0);
    const invPrice = S.products.reduce((s, p) => s + p.stock * p.price, 0);
    const byMethod = {};
    cur.forEach(s => { byMethod[s.method] = (byMethod[s.method] || 0) + s.total; });
    const moves = S.moves.filter(m => m.ts >= a && m.ts < b);
    const ins = moves.filter(m => m.type === 'in').reduce((s, m) => s + m.qty, 0);
    const outs = moves.filter(m => m.type === 'out').reduce((s, m) => s + m.qty, 0);
    const unitsSold = cur.reduce((s, x) => s + x.items.reduce((q, it) => q + it.qty, 0), 0);

    // Serie diaria
    const days = Math.round(len / DAY);
    const series = [];
    for (let i = 0; i < days; i++) {
      const d0 = a + i * DAY; const sm = summarize(salesBetween(d0, d0 + DAY));
      series.push({ label: dateStr(d0), v: ui.chartMetric === 'ventas' ? sm.total : sm.profit });
    }
    // Por hora
    const hours = Array.from({ length: 24 }, (_, h) => ({ label: h + 'h', v: 0 }));
    cur.forEach(s => { hours[new Date(s.ts).getHours()].v += s.total; });
    const hoursTrim = hours.slice(6, 23);
    const peak = hoursTrim.reduce((m, x) => x.v > m.v ? x : m, hoursTrim[0]);

    el.innerHTML = `
      <div class="chips" role="group" aria-label="Periodo">
        ${[['7', '7 días'], ['30', '30 días'], ['mes', 'Este mes']].map(([v, t]) => `<button class="chip ${ui.range === v ? 'on' : ''}" data-action="range" data-v="${v}">${t}</button>`).join('')}
      </div>
      <div class="kpis">
        ${kpi('Ventas', money0(sc.total), delta(sc.total, sp.total) + ' vs. periodo anterior')}
        ${kpi('Ganancia bruta', money0(sc.profit), 'Margen ' + pct(sc.profit / sc.total))}
        ${kpi('Gastos', money0(gastos), 'Alquiler, luz, etc.')}
        ${kpi('Ganancia neta', money0(sc.profit - gastos), sc.profit - gastos >= 0 ? '<span class="up">En positivo</span>' : '<span class="down">En pérdida</span>')}
        ${kpi('N.º de ventas', sc.count, delta(sc.count, sp.count))}
        ${kpi('Ticket promedio', money(sc.avg), unitsSold + ' unidades vendidas')}
      </div>

      <div class="card">
        <div class="row between" style="margin-bottom:8px"><h3 style="margin:0">${ui.chartMetric === 'ventas' ? 'Ventas' : 'Ganancia'} por día</h3>
          <div class="seg" style="width:170px"><button class="${ui.chartMetric === 'ventas' ? 'on' : ''}" data-action="metric" data-v="ventas">Ventas</button><button class="${ui.chartMetric === 'ganancia' ? 'on' : ''}" data-action="metric" data-v="ganancia">Ganancia</button></div>
        </div>
        <div class="muted small">${label} · toca una barra para ver el monto</div>
        ${barChart(series, { h: 170 })}
        <details class="tbl"><summary>Ver como tabla</summary>
          <table><thead><tr><th>Día</th><th class="r">${ui.chartMetric === 'ventas' ? 'Ventas' : 'Ganancia'}</th></tr></thead>
          <tbody>${series.map(s => `<tr><td>${s.label}</td><td class="r num">${money(s.v)}</td></tr>`).join('')}</tbody></table>
        </details>
      </div>

      <div class="card">
        <h3>🏆 Lo que más se vende</h3>
        ${hbars(top.map(x => ({ label: `${x.p.emoji} ${x.p.name}`, v: x.total, right: `${money0(x.total)} · ${x.qty} und` })))}
      </div>
      <div class="card">
        <h3>🐢 Lo que menos se vende</h3>
        ${hbars(bottom.map(x => ({ label: `${x.p.emoji} ${x.p.name}`, v: x.total, right: x.qty ? `${money0(x.total)} · ${x.qty} und` : 'Sin ventas' })), true, top[0] ? top[0].total : 1)}
        <p class="muted small">Considera promocionarlos o comprar menos cantidad la próxima vez.</p>
      </div>

      <div class="card">
        <h3>🕒 Horas de más venta</h3>
        <div class="muted small">La hora pico es a las <b>${peak.label}</b>. Ten todo surtido antes.</div>
        ${barChart(hoursTrim, { h: 130, every: 2 })}
      </div>

      <div class="card">
        <h3>💳 Cómo te pagan</h3>
        ${hbars(Object.keys(METHODS).map(k => ({ label: `${METHODS[k][0]} ${METHODS[k][1]}`, v: byMethod[k] || 0, right: `${money0(byMethod[k] || 0)} · ${pct((byMethod[k] || 0) / (sc.total || 1))}` })))}
      </div>

      <div class="card">
        <h3>📦 Inventario</h3>
        <div class="grid3">
          <div><div class="muted small">Entró</div><b class="num up">+${ins} und</b></div>
          <div><div class="muted small">Se vendió</div><b class="num">−${unitsSold} und</b></div>
          <div><div class="muted small">Merma / otros</div><b class="num down">−${outs} und</b></div>
        </div>
        <div class="spacer"></div>
        <div class="grid2">
          <div><div class="muted small">Valor al costo</div><b class="num">${money0(invCost)}</b></div>
          <div><div class="muted small">Valor a precio de venta</div><b class="num">${money0(invPrice)}</b></div>
        </div>
        <div class="spacer"></div>
        <div class="muted small">${sold.length} de ${S.products.length} productos tuvieron ventas · ${lowStock().length} con stock bajo</div>
        <div class="sec-title"><h3>Últimos movimientos</h3><button class="link" data-action="goto" data-v="inventario">Inventario →</button></div>
        <div class="list">${[...S.moves].sort((x, y) => y.ts - x.ts).slice(0, 6).map(moveRow).join('')}</div>
      </div>

      <div class="card">
        <div class="row between"><h3>Ventas recientes</h3></div>
        <div class="list">${[...cur].sort((x, y) => y.ts - x.ts).slice(0, 10).map(saleRow).join('')}</div>
      </div>`;
    bindCharts(el);
  }
  function kpi(l, v, d) { return `<div class="kpi"><div class="k-l">${l}</div><div class="k-v num">${v}</div><div class="k-d muted">${d}</div></div>`; }
  function moveRow(m) {
    const p = prod(m.pid); if (!p) return '';
    const isIn = m.type === 'in';
    return `<div class="li"><div class="emoji">${p.emoji}</div><div class="main"><div class="name">${esc(p.name)}</div>
      <div class="meta">${dateStr(m.ts)} · ${esc(m.note || (isIn ? 'Entrada' : 'Salida'))}</div></div>
      <div class="end"><span class="badge ${isIn ? 'good' : 'bad'}">${isIn ? '+' : '−'}${m.qty}</span></div></div>`;
  }

  // ---------- Gráficos (SVG simples) ----------
  function barChart(data, { h = 160, every } = {}) {
    const W = 360, padL = 34, padB = 20, padT = 8;
    const max = Math.max(1, ...data.map(d => d.v));
    const nice = niceMax(max);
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
      s += bh > 0 ? `<path class="bar" d="M${x},${h - padB} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${h - padB} Z"/>` : '';
      s += `<rect class="hit" x="${padL + i * bw}" y="${padT}" width="${bw}" height="${h - padT}" data-tip="${esc(d.label)}: ${esc(money(d.v))}"/>`;
      if (i % step === 0) s += `<text class="axis-t" x="${x + w / 2}" y="${h - 5}" text-anchor="middle">${esc(d.label)}</text>`;
    });
    return s + '</svg>';
  }
  function niceMax(v) { const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / p * 2) / 2 * p; }
  function shortNum(v) { return v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k' : Math.round(v); }
  function hbars(rows, low, maxOverride) {
    const max = maxOverride || Math.max(1, ...rows.map(r => r.v));
    return rows.map(r => `<div class="hbar ${low ? 'low' : ''}"><div class="hb-top"><span>${esc(r.label)}</span><span class="num muted">${r.right}</span></div>
      <div class="hb-track"><div class="hb-fill" style="width:${Math.max(r.v > 0 ? 2 : 0, r.v / max * 100)}%"></div></div></div>`).join('');
  }
  function bindCharts(el) {
    const tip = $('#tip'), phone = $('.phone');
    el.querySelectorAll('.chart').forEach(svg => {
      const show = e => {
        const t = e.target.closest('.hit'); if (!t) { tip.hidden = true; return; }
        svg.querySelectorAll('.bar').forEach(b => b.classList.add('dim'));
        const idx = [...svg.querySelectorAll('.hit')].indexOf(t);
        const bars = [...svg.querySelectorAll('.hit')].map(h => h.previousElementSibling && h.previousElementSibling.classList.contains('bar') ? h.previousElementSibling : null);
        if (bars[idx]) bars[idx].classList.remove('dim');
        const r = t.getBoundingClientRect(), pr = phone.getBoundingClientRect();
        tip.textContent = t.dataset.tip; tip.hidden = false;
        tip.style.left = Math.min(pr.width - 70, Math.max(70, r.left - pr.left + r.width / 2)) + 'px';
        tip.style.top = (svg.getBoundingClientRect().top - pr.top + 10) + 'px';
      };
      const hide = () => { tip.hidden = true; svg.querySelectorAll('.bar').forEach(b => b.classList.remove('dim')); };
      svg.addEventListener('pointermove', show);
      svg.addEventListener('pointerdown', show);
      svg.addEventListener('pointerleave', hide);
    });
  }
  view.addEventListener('scroll', () => { $('#tip').hidden = true; }, { passive: true });

  // ---------- Detalle / anular venta ----------
  function openSaleDetail(id) {
    const s = S.sales.find(x => x.id === id); if (!s) return;
    sheet(`Venta ${dateStr(s.ts)} · ${timeStr(s.ts)}`, `
      <div class="list">${s.items.map(it => { const p = prod(it.pid) || { emoji: '❓', name: 'Producto borrado' };
        return `<div class="li"><div class="emoji">${p.emoji}</div><div class="main"><div class="name">${esc(p.name)}</div><div class="meta">${it.qty} × ${money(it.price)}</div></div><div class="end num">${money(it.qty * it.price)}</div></div>`; }).join('')}</div>
      <div class="result-box"><div class="rb-row"><span>Total</span><b class="num">${money(s.total)}</b></div>
      <div class="rb-row"><span>Ganancia</span><b class="num up">${money(s.items.reduce((a, it) => a + it.qty * (it.price - it.cost), 0))}</b></div>
      <div class="rb-row"><span>Pago</span><b>${METHODS[s.method].join(' ')}${s.customer ? ' · ' + esc(s.customer) : ''}</b></div></div>
      <div class="spacer"></div>
      <button class="btn danger block" data-action="void-sale" data-v="${s.id}">Anular venta (devuelve el stock)</button>`);
  }
  function voidSale(id) {
    if (!confirm('¿Anular esta venta? Los productos regresarán al inventario.')) return;
    const i = S.sales.findIndex(x => x.id === id); if (i < 0) return;
    const [s] = S.sales.splice(i, 1);
    s.items.forEach(it => { const p = prod(it.pid); if (p) p.stock += it.qty; });
    save(); closeSheet(); render();
    toast('Venta anulada', () => { S.sales.push(s); s.items.forEach(it => { const p = prod(it.pid); if (p) p.stock -= it.qty; }); save(); render(); });
  }

  // ---------- Fiados ----------
  function openFiados() {
    const list = pendingFiado().sort((a, b) => a.ts - b.ts);
    const byC = {};
    list.forEach(s => { const c = s.customer || 'Sin nombre'; (byC[c] = byC[c] || []).push(s); });
    sheet('📒 Cuaderno de fiados', list.length ? Object.entries(byC).map(([c, arr]) => `
      <div class="card" style="box-shadow:none;border:1px solid var(--line)">
        <div class="row between"><b>${esc(c)}</b><b class="num">${money(arr.reduce((a, s) => a + s.total, 0))}</b></div>
        ${arr.map(s => `<div class="li"><div class="main"><div class="meta">${dateStr(s.ts)} · ${timeStr(s.ts)}</div><div class="name num">${money(s.total)}</div></div><button class="btn sm ghost" data-action="pay-fiado" data-v="${s.id}">Ya pagó ✓</button></div>`).join('')}
      </div>`).join('') : '<div class="empty"><div>🎉</div>Nadie te debe nada</div>');
  }

  // ---------- Gastos ----------
  function openExpense() {
    sheet('🧾 Anotar gasto', `
      <form id="fExp">
        <div class="chips">${['Alquiler', 'Luz', 'Agua', 'Bolsas', 'Transporte', 'Otro'].map(c => `<button type="button" class="chip" data-c="${c}">${c}</button>`).join('')}</div>
        <div class="field"><label for="eC">¿En qué gastaste?</label><input id="eC" class="input" required placeholder="Ej. Luz del mes"></div>
        <div class="field"><label for="eA">Monto (S/)</label><input id="eA" class="input" type="number" inputmode="decimal" step="0.1" min="0.1" required placeholder="0.00"></div>
        <button class="btn block">Guardar gasto</button>
      </form>`, body => {
      body.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { $('#eC').value = b.dataset.c; $('#eA').focus(); });
      $('#fExp').onsubmit = e => {
        e.preventDefault();
        const g = { id: uid('g'), ts: Date.now(), concept: $('#eC').value.trim(), amount: +$('#eA').value };
        S.expenses.push(g); save(); closeSheet(); render();
        toast(`Gasto de ${money(g.amount)} anotado`, () => { S.expenses = S.expenses.filter(x => x !== g); save(); render(); });
      };
    });
  }

  // =====================================================================
  // VENDER (punto de venta)
  // =====================================================================
  function renderPOS() {
    const cats = ['Todas', ...new Set(S.products.map(p => p.cat))];
    const q = ui.posQuery.toLowerCase();
    const list = S.products.filter(p => (ui.posCat === 'Todas' || p.cat === ui.posCat) && p.name.toLowerCase().includes(q));
    const count = Object.values(ui.cart).reduce((a, b) => a + b, 0);
    const total = cartTotal();
    view.innerHTML = `
      <h1>Nueva venta</h1>
      <div class="muted" style="margin-bottom:10px">Toca un producto para sumarlo a la canasta.</div>
      <div class="search"><input id="posQ" class="input" placeholder="Buscar producto…" value="${esc(ui.posQuery)}" aria-label="Buscar producto"></div>
      <div class="chips">${cats.map(c => `<button class="chip ${ui.posCat === c ? 'on' : ''}" data-action="pos-cat" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="pos-grid">${list.map(p => {
        const inCart = ui.cart[p.id] || 0;
        return `<button class="prod ${p.stock <= p.min ? 'low' : ''} ${p.stock <= 0 ? 'out' : ''} ${inCart ? 'in-cart' : ''}" data-action="add" data-v="${p.id}" aria-label="${esc(p.name)}, ${money(p.price)}">
          ${inCart ? `<span class="qty">${inCart}</span>` : ''}
          <span class="pe">${p.emoji}</span><span class="pn">${esc(p.name)}</span><span class="pp num">${money(p.price)}</span>
          <span class="ps">${p.stock <= 0 ? 'Agotado' : `Quedan ${p.stock}`}</span></button>`;
      }).join('') || '<div class="empty" style="grid-column:1/-1"><div>🔎</div>No encontramos ese producto.<br><button class="btn sm ghost" data-action="new-product" style="margin-top:8px">+ Crear producto</button></div>'}</div>
      ${count ? `<div class="cartbar"><div><div class="small" style="opacity:.8">${count} producto${count > 1 ? 's' : ''}</div><b class="num">${money(total)}</b></div>
        <div class="row"><button class="btn sm light" data-action="open-cart">Ver</button><button class="btn accent" data-action="checkout">Cobrar →</button></div></div>` : ''}`;
    const inp = $('#posQ');
    inp.oninput = () => { ui.posQuery = inp.value; const pos = inp.selectionStart; renderPOS(); const n = $('#posQ'); n.focus(); n.setSelectionRange(pos, pos); };
  }
  function cartTotal() { return Object.entries(ui.cart).reduce((s, [id, q]) => s + q * (prod(id) ? prod(id).price : 0), 0); }
  function addToCart(id, silent) {
    const p = prod(id); if (!p) return;
    const q = (ui.cart[id] || 0) + 1;
    if (q > p.stock) { toast(`⚠ Solo quedan ${p.stock} de ${esc(p.name)}`); return; }
    ui.cart[id] = q;
    if (navigator.vibrate) navigator.vibrate(15);
    if (!silent) renderPOS();
  }
  function cartRows() {
    return Object.entries(ui.cart).map(([id, q]) => { const p = prod(id);
      return `<div class="li"><div class="emoji">${p.emoji}</div><div class="main"><div class="name">${esc(p.name)}</div><div class="meta num">${money(p.price)} c/u · ${money(p.price * q)}</div></div>
      <div class="qtyctl"><button data-action="cart-dec" data-v="${id}" aria-label="Quitar uno">−</button><span class="num">${q}</span><button data-action="cart-inc" data-v="${id}" aria-label="Agregar uno">+</button></div></div>`; }).join('');
  }
  function openCart() {
    renderPOS();
    sheet('🛒 Tu canasta', `<div class="list">${cartRows()}</div>
      <div class="result-box"><div class="rb-row"><span>Total</span><span class="rb-big num">${money(cartTotal())}</span></div></div>
      <div class="spacer"></div>
      <div class="grid2"><button class="btn light" data-action="cart-clear">Vaciar</button><button class="btn" data-action="checkout">Cobrar</button></div>`);
  }
  function openCheckout() {
    const total = cartTotal();
    let method = 'efectivo';
    sheet('Cobrar', `
      <div class="result-box" style="text-align:center"><div class="muted">Total a cobrar</div><div class="rb-big num" style="font-size:36px">${money(total)}</div></div>
      <div class="pay-methods" role="radiogroup" aria-label="Método de pago">
        ${Object.entries(METHODS).map(([k, [ic, n]]) => `<button type="button" role="radio" class="pay ${k === method ? 'on' : ''}" data-m="${k}">${ic} ${n}</button>`).join('')}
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
            box.classList.toggle('bad', c < 0); box.innerHTML = c < 0 ? `<span>Falta</span><span class="num">${money(-c)}</span>` : `<span>Vuelto</span><span class="num">${money(c)}</span>`;
            $('#btnConfirm').disabled = c < 0; };
          paid.oninput = upd;
          extra.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { paid.value = (+b.dataset.b).toFixed(2); upd(); });
        } else if (method === 'fiado') {
          extra.innerHTML = `<div class="field"><label for="cust">¿Quién se lo lleva fiado?</label><input id="cust" class="input" placeholder="Nombre del vecino" list="custList"></div>
            <datalist id="custList">${[...new Set(S.sales.filter(s => s.customer).map(s => s.customer))].map(c => `<option value="${esc(c)}">`).join('')}</datalist>`;
          $('#btnConfirm').disabled = false;
        } else {
          extra.innerHTML = `<div class="insight" style="background:var(--brand-soft)"><span>📱</span><div>Verifica en tu celular que llegó el ${METHODS[method][1]} de <b>${money(total)}</b> antes de confirmar.</div></div>`;
          $('#btnConfirm').disabled = false;
        }
      }
      body.querySelectorAll('.pay').forEach(b => b.onclick = () => { method = b.dataset.m; paint(); });
      paint();
      $('#btnConfirm').onclick = () => {
        if (method === 'fiado' && !$('#cust').value.trim()) { $('#cust').focus(); toast('Escribe el nombre para el cuaderno de fiados'); return; }
        const items = Object.entries(ui.cart).map(([pid, qty]) => { const p = prod(pid); return { pid, qty, price: p.price, cost: p.cost }; });
        const sale = { id: uid('s'), ts: Date.now(), items, total: Math.round(total * 100) / 100, method };
        if (method === 'fiado') { sale.customer = $('#cust').value.trim(); sale.paid = false; }
        items.forEach(it => { prod(it.pid).stock -= it.qty; });
        S.sales.push(sale); save();
        ui.cart = {}; closeSheet(); renderPOS();
        const lows = items.map(it => prod(it.pid)).filter(p => p.stock <= p.min);
        toast(`✅ Venta de ${money(sale.total)} registrada${lows.length ? ` · ⚠ ${esc(lows[0].name)} por acabarse` : ''}`, () => {
          S.sales = S.sales.filter(x => x !== sale); items.forEach(it => { prod(it.pid).stock += it.qty; }); save(); render();
        });
      };
    });
  }

  // =====================================================================
  // INVENTARIO
  // =====================================================================
  function renderInventory() {
    const cats = ['Todos', 'Stock bajo', ...new Set(S.products.map(p => p.cat))];
    const q = ui.invQuery.toLowerCase();
    let list = S.products.filter(p => p.name.toLowerCase().includes(q));
    if (ui.invFilter === 'Stock bajo') list = list.filter(p => p.stock <= p.min);
    else if (ui.invFilter !== 'Todos') list = list.filter(p => p.cat === ui.invFilter);
    const isLow = p => (p.stock <= p.min ? 0 : 1);
    list.sort((a, b) => isLow(a) - isLow(b) || a.name.localeCompare(b.name));
    const invCost = S.products.reduce((s, p) => s + p.stock * p.cost, 0);
    view.innerHTML = `
      <div class="row between"><h1>Inventario</h1><button class="btn sm" data-action="new-product">+ Producto</button></div>
      <div class="grid3" style="margin:10px 0 12px">
        <div class="kpi"><div class="k-l">Productos</div><div class="k-v">${S.products.length}</div></div>
        <div class="kpi"><div class="k-l">Stock bajo</div><div class="k-v ${lowStock().length ? 'down' : ''}">${lowStock().length}</div></div>
        <div class="kpi"><div class="k-l">Valor</div><div class="k-v num" style="font-size:16px">${money0(invCost)}</div></div>
      </div>
      <div class="search"><input id="invQ" class="input" placeholder="Buscar en inventario…" value="${esc(ui.invQuery)}" aria-label="Buscar en inventario"></div>
      <div class="chips">${cats.map(c => `<button class="chip ${ui.invFilter === c ? 'on' : ''}" data-action="inv-filter" data-v="${esc(c)}">${c === 'Stock bajo' ? '⚠ ' : ''}${esc(c)}</button>`).join('')}</div>
      <div class="card" style="padding:4px 14px"><div class="list">${list.map(p => `
        <button class="li" data-action="product" data-v="${p.id}">
          <div class="emoji">${p.emoji}</div>
          <div class="main"><div class="name">${esc(p.name)}</div><div class="meta num">Costo ${money(p.cost)} · Venta ${money(p.price)} · Gana ${pct((p.price - p.cost) / p.price)}</div></div>
          <div class="end">${stockBadge(p)}</div></button>`).join('') || '<div class="empty"><div>📭</div>No hay productos aquí</div>'}</div></div>
      <button class="btn ghost block" data-action="restock">📥 Registrar mercadería que llegó</button>`;
    const inp = $('#invQ');
    inp.oninput = () => { ui.invQuery = inp.value; const pos = inp.selectionStart; renderInventory(); const n = $('#invQ'); n.focus(); n.setSelectionRange(pos, pos); };
  }
  function stockBadge(p) {
    if (p.stock <= 0) return '<span class="badge bad">Agotado</span>';
    if (p.stock <= p.min) return `<span class="badge bad">⚠ ${p.stock}</span>`;
    if (p.stock <= p.min * 1.5) return `<span class="badge warn">${p.stock}</span>`;
    return `<span class="badge good">${p.stock}</span>`;
  }
  function openProduct(id) {
    const p = prod(id); if (!p) return;
    const since = Date.now() - 30 * DAY;
    const st = productStats(S.sales.filter(s => s.ts >= since)).find(x => x.p.id === id);
    const perDay = st.qty / 30;
    const daysLeft = perDay > 0 ? Math.floor(p.stock / perDay) : null;
    const hist = S.moves.filter(m => m.pid === id).sort((a, b) => b.ts - a.ts).slice(0, 6);
    sheet(`${p.emoji} ${p.name}`, `
      <div class="grid3">
        <div class="kpi"><div class="k-l">Stock</div><div class="k-v">${p.stock}</div><div class="k-d muted">mín. ${p.min}</div></div>
        <div class="kpi"><div class="k-l">Vendidos 30d</div><div class="k-v">${st.qty}</div><div class="k-d muted">${perDay.toFixed(1)}/día</div></div>
        <div class="kpi"><div class="k-l">Alcanza</div><div class="k-v">${daysLeft === null ? '—' : daysLeft}</div><div class="k-d muted">días aprox.</div></div>
      </div>
      <div class="result-box">
        <div class="rb-row"><span>Precio de costo</span><b class="num">${money(p.cost)}</b></div>
        <div class="rb-row"><span>Precio de venta</span><b class="num">${money(p.price)}</b></div>
        <div class="rb-row"><span>Ganas por unidad</span><b class="num up">${money(p.price - p.cost)} (${pct((p.price - p.cost) / p.price)})</b></div>
        <div class="rb-row"><span>Ganancia últimos 30 días</span><b class="num">${money(st.profit)}</b></div>
      </div>
      <div class="spacer"></div>
      <div class="grid2"><button class="btn" data-action="move-in" data-v="${id}">📥 Entrada</button><button class="btn light" data-action="move-out" data-v="${id}">📤 Salida / merma</button></div>
      <div class="spacer"></div>
      <button class="btn ghost block" data-action="edit-product" data-v="${id}">✏️ Editar producto</button>
      <div class="sec-title"><h3>Movimientos</h3></div>
      <div class="list">${hist.map(moveRow).join('') || '<div class="muted small">Sin movimientos registrados.</div>'}</div>`);
  }
  function openMove(id, type) {
    const isIn = type === 'in';
    sheet(isIn ? '📥 Llegó mercadería' : '📤 Salida / merma', `
      <form id="fMove">
        <div class="field"><label for="mP">Producto</label>
          <select id="mP" class="input" required>${id ? '' : '<option value="">Elige un producto…</option>'}${[...S.products].sort((a, b) => (a.stock <= a.min ? 0 : 1) - (b.stock <= b.min ? 0 : 1) || a.name.localeCompare(b.name)).map(p => `<option value="${p.id}" ${p.id === id ? 'selected' : ''}>${p.emoji} ${esc(p.name)} (hay ${p.stock})${p.stock <= p.min ? ' ⚠' : ''}</option>`).join('')}</select></div>
        <div class="field"><label for="mQ">Cantidad (unidades)</label><input id="mQ" class="input num" type="number" inputmode="numeric" min="1" step="1" required autofocus></div>
        ${isIn ? `<div class="field"><label for="mC">Costo por unidad (opcional, actualiza el precio de costo)</label><input id="mC" class="input num" type="number" inputmode="decimal" step="0.01" min="0"></div>` :
        `<div class="chips">${['Merma / vencido', 'Consumo propio', 'Se rompió', 'Regalo / yapa'].map(n => `<button type="button" class="chip" data-n="${n}">${n}</button>`).join('')}</div>`}
        <div class="field"><label for="mN">Nota</label><input id="mN" class="input" value="${isIn ? 'Compra a distribuidor' : 'Merma / vencido'}"></div>
        <div id="mHint" class="muted small" style="margin-bottom:10px"></div>
        <button class="btn block">${isIn ? 'Sumar al inventario' : 'Restar del inventario'}</button>
      </form>`, body => {
      body.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { $('#mN').value = b.dataset.n; });
      const hint = () => { const p = prod($('#mP').value); const q = +$('#mQ').value || 0;
        $('#mHint').textContent = p ? `Quedará en ${isIn ? p.stock + q : p.stock - q} unidades.` : ''; };
      $('#mP').onchange = hint; $('#mQ').oninput = hint;
      $('#fMove').onsubmit = e => {
        e.preventDefault();
        const p = prod($('#mP').value); const q = Math.floor(+$('#mQ').value);
        if (!p || q <= 0) return;
        if (!isIn && q > p.stock) { toast(`⚠ No puedes sacar más de ${p.stock}`); return; }
        const oldCost = p.cost;
        const m = { id: uid('m'), ts: Date.now(), pid: p.id, type, qty: q, note: $('#mN').value.trim() };
        p.stock += isIn ? q : -q;
        if (isIn && $('#mC').value) p.cost = +$('#mC').value;
        S.moves.push(m); save(); closeSheet(); render();
        toast(`${isIn ? '+' : '−'}${q} ${esc(p.name)}`, () => { p.stock -= isIn ? q : -q; p.cost = oldCost; S.moves = S.moves.filter(x => x !== m); save(); render(); });
      };
      hint();
    });
  }
  function openProductForm(id) {
    const p = id ? prod(id) : { emoji: '📦', name: '', cat: 'Abarrotes', cost: '', price: '', stock: '', min: 5 };
    const cats = [...new Set(S.products.map(x => x.cat))];
    const emojis = ['📦', '🥤', '🍚', '🥛', '🍪', '🧼', '🍞', '🥚', '🍫', '🧴', '🍺', '🥫', '🧂', '🍋', '🥔', '🍌'];
    sheet(id ? 'Editar producto' : 'Nuevo producto', `
      <form id="fProd">
        <div class="field"><label>Ícono</label><div class="chips" id="emo">${emojis.map(e => `<button type="button" class="chip ${e === p.emoji ? 'on' : ''}" data-e="${e}" style="font-size:20px">${e}</button>`).join('')}</div></div>
        <div class="field"><label for="pN">Nombre</label><input id="pN" class="input" required value="${esc(p.name)}" placeholder="Ej. Leche evaporada" ${id ? '' : 'autofocus'}></div>
        <div class="field"><label for="pC">Categoría</label><input id="pC" class="input" list="catList" value="${esc(p.cat)}"><datalist id="catList">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
        <div class="grid2">
          <div class="field"><label for="pCo">Costo (S/)</label><input id="pCo" class="input num" type="number" inputmode="decimal" step="0.01" min="0" required value="${p.cost}"></div>
          <div class="field"><label for="pPr">Precio venta (S/)</label><input id="pPr" class="input num" type="number" inputmode="decimal" step="0.01" min="0" required value="${p.price}"></div>
          <div class="field"><label for="pSt">Stock actual</label><input id="pSt" class="input num" type="number" inputmode="numeric" min="0" step="1" required value="${p.stock}"></div>
          <div class="field"><label for="pMi">Avisarme si baja de</label><input id="pMi" class="input num" type="number" inputmode="numeric" min="0" step="1" required value="${p.min}"></div>
        </div>
        <div id="pHint" class="muted small" style="margin-bottom:10px"></div>
        <button class="btn block">${id ? 'Guardar cambios' : 'Crear producto'}</button>
        ${id ? `<div class="spacer"></div><button type="button" id="pDel" class="btn danger block">Eliminar producto</button>` : ''}
      </form>`, body => {
      let emoji = p.emoji;
      body.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { emoji = b.dataset.e; body.querySelectorAll('[data-e]').forEach(x => x.classList.toggle('on', x === b)); });
      const hint = () => { const c = +$('#pCo').value, pr = +$('#pPr').value; const h = $('#pHint');
        if (c && pr) h.innerHTML = pr < c ? '<span class="down">⚠ Estás vendiendo por debajo del costo.</span>' : `Ganas ${money(pr - c)} por unidad (${pct((pr - c) / pr)}).`; else h.textContent = ''; };
      $('#pCo').oninput = hint; $('#pPr').oninput = hint; hint();
      $('#fProd').onsubmit = e => {
        e.preventDefault();
        const data = { emoji, name: $('#pN').value.trim(), cat: $('#pC').value.trim() || 'Otros', cost: +$('#pCo').value, price: +$('#pPr').value, stock: Math.floor(+$('#pSt').value), min: Math.floor(+$('#pMi').value) };
        if (id) Object.assign(p, data); else S.products.push({ id: uid('p'), ...data });
        save(); closeSheet(); render(); toast(id ? 'Producto actualizado' : `✅ ${esc(data.name)} agregado`);
      };
      if (id) $('#pDel').onclick = () => {
        if (!confirm(`¿Eliminar "${p.name}"? Las ventas anteriores se mantienen.`)) return;
        const idx = S.products.indexOf(p); S.products.splice(idx, 1); save(); closeSheet(); render();
        toast('Producto eliminado', () => { S.products.splice(idx, 0, p); save(); render(); });
      };
    });
  }

  // =====================================================================
  // CALCULAR
  // =====================================================================
  const calc = { expr: '', tape: [] };
  function renderCalc() {
    const m = ui.calcMode;
    view.innerHTML = `
      <h1>Calcular</h1>
      <div class="seg" style="margin:8px 0 12px">
        <button class="${m === 'calc' ? 'on' : ''}" data-action="calc-mode" data-v="calc">🧮 Calculadora</button>
        <button class="${m === 'margen' ? 'on' : ''}" data-action="calc-mode" data-v="margen">💰 Precio</button>
        <button class="${m === 'reparto' ? 'on' : ''}" data-action="calc-mode" data-v="reparto">➗ Repartir</button>
      </div>
      <div id="calcBody"></div>`;
    ({ calc: calcBasic, margen: calcMargin, reparto: calcSplit })[m]($('#calcBody'));
  }
  function calcBasic(el) {
    const keys = [['C', 'fn'], ['⌫', 'fn'], ['%', 'fn'], ['÷', 'op'], ['7'], ['8'], ['9'], ['×', 'op'], ['4'], ['5'], ['6'], ['−', 'op'], ['1'], ['2'], ['3'], ['+', 'op'], ['00'], ['0'], ['.'], ['=', 'eq']];
    el.innerHTML = `
      <div class="calc-screen" aria-live="polite"><div class="calc-expr" id="cE"></div><div class="calc-val num" id="cV">0</div></div>
      <div class="keys">${keys.map(([k, c]) => `<button class="key ${c || ''}" data-k="${k}" aria-label="${{ '÷': 'dividir', '×': 'multiplicar', '−': 'restar', '+': 'sumar', '⌫': 'borrar', 'C': 'limpiar' }[k] || k}">${k}</button>`).join('')}</div>
      <div class="tape" id="cT"></div>
      <p class="muted small">Tip: el % calcula sobre el número anterior. Ej: 50 + 10% = 55.</p>`;
    const paint = () => {
      $('#cE').textContent = calc.expr || ' ';
      const v = evalExpr(calc.expr);
      $('#cV').textContent = v === null ? (calc.expr ? '…' : '0') : fmtNum(v);
      $('#cT').innerHTML = calc.tape.slice(-8).reverse().map(t => `<div><span>${esc(t[0])}</span><b>${fmtNum(t[1])}</b></div>`).join('');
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
    // Porcentaje: a + b% => a + a*b/100 ; a × b% => a*b/100
    let s = e.replace(/(\d+(?:\.\d+)?)([+−])(\d+(?:\.\d+)?)%/g, (m, a, op, b) => `${a}${op}(${a}*${b}/100)`)
      .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
      .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    if (/[^0-9+\-*/().]/.test(s) || /[+\-*/.]$/.test(s)) return null;
    try { const v = Function('"use strict";return (' + s + ')')(); return isFinite(v) ? v : null; } catch (x) { return null; }
  }
  const fmtNum = v => (Math.round(v * 100) / 100).toLocaleString('es-PE', { maximumFractionDigits: 2 });

  function calcMargin(el) {
    el.innerHTML = `
      <div class="card">
        <h3>¿A cuánto lo vendo?</h3>
        <div class="field"><label for="mPack">Costo del paquete / caja (S/)</label><input id="mPack" class="input num" type="number" inputmode="decimal" step="0.1" value="27"></div>
        <div class="field"><label for="mUnits">Unidades que trae</label><input id="mUnits" class="input num" type="number" inputmode="numeric" value="12"></div>
        <div class="field"><label for="mPct">¿Cuánto quieres ganar? <b id="mPctL">25%</b></label><input id="mPct" type="range" min="5" max="80" value="25" style="width:100%;accent-color:var(--brand)"></div>
        <div class="result-box" id="mRes"></div>
      </div>
      <div class="card">
        <h3>¿Cuánto gano con este precio?</h3>
        <div class="grid2">
          <div class="field"><label for="gC">Me cuesta (S/)</label><input id="gC" class="input num" type="number" inputmode="decimal" step="0.1" value="1.80"></div>
          <div class="field"><label for="gP">Lo vendo a (S/)</label><input id="gP" class="input num" type="number" inputmode="decimal" step="0.1" value="2.50"></div>
        </div>
        <div class="field"><label for="gQ">Si vendo (unidades al mes)</label><input id="gQ" class="input num" type="number" inputmode="numeric" value="150"></div>
        <div class="result-box" id="gRes"></div>
      </div>`;
    const upd = () => {
      const pack = +$('#mPack').value, u = +$('#mUnits').value || 1, p = +$('#mPct').value / 100;
      $('#mPctL').textContent = Math.round(p * 100) + '%';
      const unit = pack / u, price = unit / (1 - p), rounded = Math.ceil(price * 10) / 10;
      $('#mRes').innerHTML = `<div class="rb-row"><span>Te cuesta cada uno</span><b class="num">${money(unit)}</b></div>
        <div class="rb-row"><span>Precio sugerido</span><span class="rb-big num">${money(rounded)}</span></div>
        <div class="rb-row"><span>Ganas por unidad</span><b class="num up">${money(rounded - unit)}</b></div>
        <div class="rb-row"><span>Ganas por paquete</span><b class="num up">${money((rounded - unit) * u)}</b></div>
        <div class="muted small">Redondeado a los 10 céntimos para dar vuelto fácil. El % es margen sobre el precio de venta.</div>`;
      const c = +$('#gC').value, pr = +$('#gP').value, q = +$('#gQ').value || 0;
      $('#gRes').innerHTML = pr < c ? '<div class="down"><b>⚠ Estás perdiendo plata con ese precio.</b></div>' :
        `<div class="rb-row"><span>Ganas por unidad</span><b class="num up">${money(pr - c)}</b></div>
        <div class="rb-row"><span>Margen</span><b class="num">${pct((pr - c) / (pr || 1))}</b></div>
        <div class="rb-row"><span>Al mes ganarías</span><span class="rb-big num">${money((pr - c) * q)}</span></div>`;
    };
    el.querySelectorAll('input').forEach(i => i.oninput = upd); upd();
  }
  function calcSplit(el) {
    const ms = monthStart(), prevMs = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).getTime();
    const opts = [
      ['Este mes', summarize(salesBetween(ms, Date.now() + DAY)).profit - expensesBetween(ms, Date.now() + DAY)],
      ['Mes pasado', summarize(salesBetween(prevMs, ms)).profit - expensesBetween(prevMs, ms)],
    ];
    el.innerHTML = `
      <div class="card">
        <h3>Reparte tu ganancia</h3>
        <div class="muted small" style="margin-bottom:8px">Usa la ganancia neta registrada o escribe otro monto.</div>
        <div class="chips">${opts.map(([l, v]) => `<button type="button" class="chip" data-g="${v.toFixed(2)}">${l}: ${money0(v)}</button>`).join('')}</div>
        <div class="field"><label for="sG">Ganancia a repartir (S/)</label><input id="sG" class="input num" type="number" inputmode="decimal" step="0.1" value="${Math.max(0, opts[1][1]).toFixed(2)}"></div>
        <div class="field"><label for="sR">Guardar para reponer mercadería <b id="sRL">30%</b></label><input id="sR" type="range" min="0" max="80" step="5" value="30" style="width:100%;accent-color:var(--brand)"></div>
        <div class="field"><label for="sA">Ahorro / emergencias <b id="sAL">10%</b></label><input id="sA" type="range" min="0" max="50" step="5" value="10" style="width:100%;accent-color:var(--brand)"></div>
        <div class="field"><label for="sN">¿Entre cuántas personas?</label>
          <div class="qtyctl"><button type="button" id="sMinus">−</button><span id="sNv" class="num">2</span><button type="button" id="sPlus">+</button></div></div>
        <div class="result-box" id="sRes"></div>
      </div>`;
    let n = 2;
    const upd = () => {
      const g = +$('#sG').value || 0, r = +$('#sR').value / 100, a = +$('#sA').value / 100;
      $('#sRL').textContent = Math.round(r * 100) + '%'; $('#sAL').textContent = Math.round(a * 100) + '%'; $('#sNv').textContent = n;
      const rest = Math.max(0, g * (1 - r - a));
      $('#sRes').innerHTML = (r + a > 1 ? '<div class="down small">⚠ Reponer + ahorro supera el 100%.</div>' : '') + `
        <div class="rb-row"><span>📦 Para reponer</span><b class="num">${money(g * r)}</b></div>
        <div class="rb-row"><span>🐷 Ahorro</span><b class="num">${money(g * a)}</b></div>
        <div class="rb-row"><span>👥 Para repartir</span><b class="num">${money(rest)}</b></div>
        <hr style="border:0;border-top:1px solid #cfe5db">
        <div class="rb-row"><span>Le toca a cada uno</span><span class="rb-big num">${money(rest / n)}</span></div>`;
    };
    el.querySelectorAll('input').forEach(i => i.oninput = upd);
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { $('#sG').value = b.dataset.g; upd(); });
    $('#sMinus').onclick = () => { n = Math.max(1, n - 1); upd(); };
    $('#sPlus').onclick = () => { n = Math.min(10, n + 1); upd(); };
    upd();
  }

  // =====================================================================
  // ASISTENTE (IA simulada — reglas locales; luego se conecta un LLM)
  // =====================================================================
  const QUESTIONS = ['¿Qué se vendió más esta semana?', '¿Qué tengo que reponer?', '¿Cuánto gané este mes?', '¿Qué se vende menos?', '¿A qué hora vendo más?', '¿Quién me debe?', 'Dame un consejo'];
  function renderAI() {
    if (!ui.chat.length) ui.chat.push({ who: 'bot', text: `¡Hola! Soy tu asistente de ${S.shopName} 🤖\nReviso tus ventas, inventario y gastos para darte respuestas rápidas. Toca una pregunta o escríbeme.` });
    view.innerHTML = `
      <div class="ai-banner"><b>✨ Asistente Caserito</b>Versión de prueba: las respuestas se calculan con tus datos dentro del celular. Más adelante se conectará una IA real que podrá entender cualquier pregunta.</div>
      <div class="chat" id="chat">${ui.chat.map(m => `<div class="msg ${m.who}">${m.html || esc(m.text)}</div>`).join('')}</div>
      <div class="composer">
        <div class="chips">${QUESTIONS.map(q => `<button class="chip" data-action="ask" data-v="${esc(q)}">${esc(q)}</button>`).join('')}</div>
        <form id="aiF"><input id="aiQ" class="input" placeholder="Pregunta algo de tu bodega…" aria-label="Escribe tu pregunta" autocomplete="off"><button class="btn" aria-label="Enviar">➤</button></form>
      </div>`;
    $('#aiF').onsubmit = e => { e.preventDefault(); const q = $('#aiQ').value.trim(); if (q) askAI(q); };
    view.scrollTop = view.scrollHeight;
  }
  function askAI(q) {
    ui.chat.push({ who: 'me', text: q });
    ui.chat.push({ who: 'bot', html: answer(q) });
    renderAI();
  }
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function answer(q) {
    const t = norm(q);
    const week = salesBetween(dayStart() - 6 * DAY, dayStart() + DAY);
    if (/(menos|lento|no se vende|peor)/.test(t)) {
      const b = productStats(salesBetween(Date.now() - 30 * DAY, Date.now() + DAY)).sort((a, b) => a.total - b.total).slice(0, 4);
      return `En los últimos 30 días, lo que menos se mueve es:\n${b.map(x => `• ${x.p.emoji} ${esc(x.p.name)}: ${x.qty} und (${money(x.total)})`).join('\n')}\n\n💡 Pon estos productos cerca de la caja o haz un combo con algo que se venda bien.`;
    }
    if (/(mas|top|mejor).*(vend)|vend.*(mas)|popular/.test(t)) {
      const top = productStats(week).sort((a, b) => b.total - a.total).slice(0, 5);
      return `Esta semana lo que más vendiste fue:\n${top.map((x, i) => `${i + 1}. ${x.p.emoji} ${esc(x.p.name)} — ${x.qty} und, ${money(x.total)}`).join('\n')}\n\nNunca dejes que se te acaben 😉`;
    }
    if (/(repon|reponer|comprar|acab|stock|falta|pedido)/.test(t)) {
      const since = Date.now() - 14 * DAY;
      const st = productStats(S.sales.filter(s => s.ts >= since));
      const rows = lowStock().map(p => { const s = st.find(x => x.p.id === p.id); const perDay = s.qty / 14; const sug = Math.max(p.min * 2 - p.stock, Math.ceil(perDay * 7) - p.stock, 1);
        return { p, sug, cost: sug * p.cost }; });
      if (!rows.length) return 'Todo tu inventario está por encima del mínimo. ¡Bien ahí! 👏';
      return `Tienes ${rows.length} productos por acabarse. Te sugiero pedir (para ~1 semana):\n${rows.map(r => `• ${r.p.emoji} ${esc(r.p.name)}: hay ${r.p.stock}, pide ${r.sug}`).join('\n')}\n\n💵 Costo aproximado del pedido: <b>${money(rows.reduce((a, r) => a + r.cost, 0))}</b>`;
    }
    if (/(gan|utilidad|cuanto.*(hice|saque))/.test(t)) {
      const m = summarize(salesBetween(monthStart(), Date.now() + DAY)); const g = expensesBetween(monthStart(), Date.now() + DAY);
      return `En ${MONTHS[new Date().getMonth()]} llevas:\n• Ventas: ${money(m.total)}\n• Ganancia de productos: ${money(m.profit)} (${pct(m.profit / (m.total || 1))})\n• Gastos anotados: ${money(g)}\n• <b>Ganancia neta: ${money(m.profit - g)}</b>\n\nPuedes repartirla en Calcular → Repartir.`;
    }
    if (/(vend|venta).*(hoy|dia)|hoy/.test(t)) {
      const d = summarize(salesBetween(dayStart(), dayStart() + DAY));
      return `Hoy llevas ${d.count} ventas por ${money(d.total)} y una ganancia de ${money(d.profit)}.`;
    }
    if (/(hora|cuando)/.test(t)) {
      const h = Array(24).fill(0); salesBetween(Date.now() - 30 * DAY, Date.now() + DAY).forEach(s => { h[new Date(s.ts).getHours()] += s.total; });
      const order = h.map((v, i) => [i, v]).sort((a, b) => b[1] - a[1]).slice(0, 3);
      return `Tus horas fuertes (últimos 30 días) son:\n${order.map(([i, v]) => `• ${i}:00 – ${i + 1}:00 → ${money(v)}`).join('\n')}\n\n💡 Ten el pan, los huevos y las bebidas frías listos antes de esas horas.`;
    }
    if (/(debe|fiad|cobrar|deuda)/.test(t)) {
      const byC = {}; pendingFiado().forEach(s => { const c = s.customer || 'Sin nombre'; byC[c] = (byC[c] || 0) + s.total; });
      const e = Object.entries(byC).sort((a, b) => b[1] - a[1]);
      return e.length ? `Te deben ${money(e.reduce((a, x) => a + x[1], 0))} en total:\n${e.map(([c, v]) => `• ${esc(c)}: ${money(v)}`).join('\n')}` : 'Nadie te debe nada. 🎉';
    }
    if (/(yape|plin|efectivo|pago|pagan)/.test(t)) {
      const by = {}; let tot = 0; salesBetween(Date.now() - 30 * DAY, Date.now() + DAY).forEach(s => { by[s.method] = (by[s.method] || 0) + s.total; tot += s.total; });
      return `Así te pagaron en los últimos 30 días:\n${Object.keys(METHODS).map(k => `• ${METHODS[k].join(' ')}: ${money(by[k] || 0)} (${pct((by[k] || 0) / (tot || 1))})`).join('\n')}`;
    }
    if (/(consejo|recomend|tip|ayuda|mejorar)/.test(t)) return insights().map(x => '• ' + x).join('\n\n');
    return `Todavía estoy aprendiendo 🙂 Por ahora puedo responder sobre: ventas de hoy, lo más y menos vendido, qué reponer, ganancias del mes, horas pico, fiados y métodos de pago.\n\nCuando se conecte la IA real podré responder cualquier pregunta.`;
  }
  function insights() {
    const out = [];
    const low = lowStock();
    if (low.length) out.push(`<b>${esc(low[0].name)}</b> está por acabarse (quedan ${low[0].stock}). ${low.length > 1 ? `Hay ${low.length - 1} productos más con stock bajo.` : ''}`);
    const st = productStats(salesBetween(Date.now() - 30 * DAY, Date.now() + DAY));
    const best = [...st].sort((a, b) => b.profit - a.profit)[0];
    if (best) out.push(`Tu producto más rentable del mes es <b>${esc(best.p.name)}</b>: te dejó ${money(best.profit)} de ganancia.`);
    const thin = S.products.filter(p => (p.price - p.cost) / p.price < 0.15);
    if (thin.length) out.push(`${thin.length} productos tienen margen menor a 15% (ej. ${esc(thin[0].name)}). Revisa si puedes subir unos céntimos.`);
    const fi = pendingFiado().reduce((s, x) => s + x.total, 0);
    if (fi > 50) out.push(`Tienes ${money(fi)} en fiados por cobrar. Recuérdales a tus caseritos 📒`);
    return out;
  }

  // ---------- Ayuda y ajustes ----------
  function openHelp() {
    sheet('¿Cómo uso Caserito?', `
      <ol class="help-list">
        <li><b>🛒 Vender:</b> toca los productos, luego <i>Cobrar</i>. Elige efectivo, Yape, Plin o fiado. Te calcula el vuelto.</li>
        <li><b>📦 Inventario:</b> cuando llegue mercadería usa <i>Registrar mercadería</i>. Los productos en rojo se están acabando.</li>
        <li><b>🏠 Inicio:</b> en <i>Vista simple</i> ves lo importante del día. En <i>Vista completa</i> ves gráficos, lo más y menos vendido, entradas y salidas.</li>
        <li><b>🧮 Calcular:</b> calculadora, precio sugerido según cuánto quieres ganar y reparto de ganancias.</li>
        <li><b>✨ Asistente:</b> pregúntale cosas de tu bodega.</li>
        <li><b>¿Te equivocaste?</b> Casi todo se puede <i>Deshacer</i> desde el aviso de abajo, o anular una venta tocándola.</li>
      </ol>
      <p class="muted small">Tus datos se guardan solo en este celular (prototipo).</p>`);
  }
  function openSettings() {
    sheet('Ajustes', `
      <div class="field"><label for="stN">Nombre de tu bodega</label><input id="stN" class="input" value="${esc(S.shopName)}"></div>
      <button id="stSave" class="btn block">Guardar</button>
      <div class="spacer"></div>
      <button id="stExp" class="btn light block">⬇ Descargar copia de seguridad</button>
      <div class="spacer"></div>
      <button id="stReset" class="btn danger block">Restaurar datos de demostración</button>
      <div class="spacer"></div>
      <button id="stEmpty" class="btn danger block">Empezar desde cero (borrar todo)</button>
      <p class="muted small">Caserito · prototipo v0.1</p>`, () => {
      $('#stSave').onclick = () => { S.shopName = $('#stN').value.trim() || S.shopName; save(); closeSheet(); render(); toast('Guardado'); };
      $('#stExp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' })); a.download = 'caserito-respaldo.json'; a.click(); };
      $('#stReset').onclick = () => { if (confirm('¿Reemplazar tus datos por los de demostración?')) { S = window.CASERITO_DEMO(); save(); closeSheet(); ui.chat = []; render(); toast('Datos de demostración restaurados'); } };
      $('#stEmpty').onclick = () => { if (confirm('Se borrarán TODOS los productos, ventas y gastos. ¿Continuar?')) { S = { version: 1, shopName: S.shopName, mode: 'simple', products: [], sales: [], moves: [], expenses: [] }; save(); closeSheet(); ui.chat = []; render(); toast('Listo, empieza agregando tus productos'); } };
    });
  }

  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
