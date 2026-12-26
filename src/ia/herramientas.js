// Las consultas que puede hacer la IA, resueltas DENTRO del celular y de solo lectura.
// Cada una devuelve { titulo, filas: [[nombre, valor, nota]], nota } con las cifras ya escritas:
// es lo que lee la IA y también lo que se muestra si su respuesta no se puede comprobar.
(function (root) {
  'use strict';
  const DAY = 86400000;
  const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  // Marca lo que puede llevar nombres de personas (clientes, notas, conceptos) para taparlo antes de enviarlo
  const persona = t => `\uE000${t}\uE001`;
  const recorrer = (v, fn) => (typeof v === 'string' ? fn(v) : Array.isArray(v) ? v.map(x => recorrer(x, fn)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, recorrer(x, fn)])) : v);
  const sinMarcas = v => recorrer(v, t => t.replace(/[\uE000\uE001]/g, ''));
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // d: funciones de app.js, para usar siempre los mismos cálculos oficiales
  function crear(d) {
    const { money, pct, fullName, METHODS } = d;
    const dia = t => new Date(t).toLocaleDateString('es-PE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
    const hora = t => new Date(t).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    function rango(a) {
      const leer = t => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || '')); if (!m) return null; const f = new Date(+m[1], m[2] - 1, +m[3]); return f.getMonth() === m[2] - 1 ? f : null; };
      const f = new Date(), y = a.hasta ? leer(a.hasta) : f, x = a.desde ? leer(a.desde) : y && new Date(y.getFullYear(), y.getMonth(), y.getDate() - 29);
      if (!x || !y || x > y) throw new Error('Fechas no válidas: usa AAAA-MM-DD y que "desde" no sea después de "hasta"');
      const fin = new Date(y.getFullYear(), y.getMonth(), y.getDate() + 1).getTime();
      return { a: x.getTime(), b: fin, texto: x.getTime() === y.getTime() ? dia(x) : `${dia(x)} al ${dia(y)}` };
    }
    const enRango = (l, r) => l.filter(x => x.ts >= r.a && x.ts < r.b).sort((x, y) => y.ts - x.ts);
    const cortar = (filas, n) => ({ cantidad: `${filas.length} en total`, filas: filas.slice(0, n), nota: filas.length > n ? `Se muestran ${n} de ${filas.length}` : '' });
    const coincide = (p, t) => { const donde = norm([p.name, p.size, p.brand, p.cat].join(' ')); return norm(t).split(/\s+/).filter(w => w.length > 1).every(w => donde.includes(w.length > 4 ? w.replace(/s$/, '') : w)); };

    const H = {
      resumen(a) {
        const r = rango(a), l = d.salesBetween(r.a, r.b), m = d.summarize(l), g = d.expensesBetween(r.a, r.b);
        const pagos = Object.keys(METHODS).map(k => [METHODS[k].n, l.filter(s => s.method === k).reduce((s, x) => s + x.total, 0)]).filter(x => x[1] > 0);
        return { titulo: 'Resumen: ' + r.texto, filas: [['Ventas', money(m.total), `${m.count} ventas`], ['Ganancia de productos', money(m.profit), pct(m.profit / (m.total || 1)) + ' de lo vendido'], ['Gastos anotados', money(g)], ['Ganancia neta', money(m.profit - g), 'después de gastos'], ['Venta promedio', money(m.avg)], ...pagos.map(([n, v]) => ['Pagado con ' + n, money(v), pct(v / (m.total || 1))])] };
      },
      productos_vendidos(a) {
        const r = rango(a), menos = a.orden === 'menos';
        let l = d.productStats(d.salesBetween(r.a, r.b)).filter(x => menos || x.qty > 0);
        if (a.categoria) l = l.filter(x => coincide(x.p, a.categoria));
        l.sort((x, y) => (menos ? x.qty - y.qty || x.total - y.total : y.qty - x.qty || y.total - x.total));
        return { titulo: `Lo ${menos ? 'menos' : 'más'} vendido: ${r.texto}`, ...cortar(l.map(x => [fullName(x.p), `${x.qty} unidades`, `venta ${money(x.total)}, ganancia ${money(x.profit)}`]), 10) };
      },
      buscar_producto(a) {
        const st = d.productStats(d.salesBetween(Date.now() - 30 * DAY, Date.now() + DAY)).filter(x => coincide(x.p, a.texto || ''));
        return { titulo: `Productos: ${a.texto}`, ...cortar(st.sort((x, y) => y.qty - x.qty).map(({ p, qty }) => [fullName(p), `precio ${money(p.price)}`, `costo ${money(p.cost)}, ganas ${money(p.price - p.cost)} (${pct((p.price - p.cost) / (p.price || 1))}); quedan ${p.stock}, mínimo ${p.min}; ${qty} vendidos en 30 días; ${p.cat}`]), 12) };
      },
      inventario(a) {
        const P = d.estado().products, fila = p => [fullName(p), p.stock > 0 ? `quedan ${p.stock}` : 'agotado', `mínimo ${p.min}`];
        if (a.filtro === 'agotados') return { titulo: 'Agotados', ...cortar(P.filter(p => p.stock <= 0).map(fila), 25) };
        if (a.filtro === 'por_acabarse') return { titulo: 'Por acabarse', ...cortar(d.lowStock().map(fila), 25) };
        if (a.filtro === 'poca_ganancia') return { titulo: 'Los que dejan menos de 15%', ...cortar(P.filter(p => p.price && (p.price - p.cost) / p.price < 0.15).sort((x, y) => (x.price - x.cost) / x.price - (y.price - y.cost) / y.price).map(p => [fullName(p), pct((p.price - p.cost) / p.price), `costo ${money(p.cost)}, precio ${money(p.price)}`]), 15) };
        const porCat = {}; P.forEach(p => { porCat[p.cat] = (porCat[p.cat] || 0) + 1; });
        return { titulo: 'Inventario', filas: [['Productos', String(P.length)], ['Por acabarse', String(d.lowStock().length)], ['Agotados', String(P.filter(p => p.stock <= 0).length)], ['Valor al costo', money(P.reduce((s, p) => s + p.cost * p.stock, 0))], ...Object.entries(porCat).map(([c, n]) => ['Categoría ' + c, `${n} productos`])] };
      },
      que_reponer() {
        const { rows, total, hayVentas } = d.reponer();
        return { titulo: 'Qué reponer', cantidad: `${rows.length} productos`, filas: rows.map(r => [fullName(r.p), `pide ${r.sug}`, `quedan ${r.p.stock}, costaría ${money(r.cost)}`]), nota: rows.length ? `${hayVentas ? 'Sugerencia para una semana' : 'Solo para pasar el mínimo: aún no hay ventas para calcular mejor'}. Costo total aproximado: ${money(total)}` : 'Todo está por encima del mínimo' };
      },
      fiados(a) {
        const por = {};
        d.pendingFiado().forEach(s => { const c = s.customer || 'Sin nombre'; (por[c] = por[c] || { t: 0, n: 0, desde: s.ts }).t += s.total; por[c].n++; por[c].desde = Math.min(por[c].desde, s.ts); });
        let l = Object.entries(por).sort((x, y) => y[1].t - x[1].t);
        if (a.cliente) l = l.filter(([c]) => norm(c).includes(norm(a.cliente)));
        return { titulo: 'Fiados por cobrar', ...cortar(l.map(([c, x]) => [persona(c), money(x.t), `${x.n} ${x.n === 1 ? 'compra' : 'compras'}, desde el ${dia(x.desde)}`]), 30), total: money(l.reduce((s, x) => s + x[1].t, 0)) };
      },
      horas_fuertes() {
        const hs = Array(24).fill(0), ds = Array(7).fill(0);
        d.salesBetween(Date.now() - 30 * DAY, Date.now() + DAY).forEach(s => { const f = new Date(s.ts); hs[f.getHours()] += s.total; ds[f.getDay()] += s.total; });
        const top = (l, n) => l.map((v, i) => [i, v]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, n);
        const D = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
        return { titulo: 'Cuándo se vende más (30 días)', filas: [...top(hs, 5).map(([i, v]) => [`${i}:00 a ${i + 1}:00`, money(v)]), ...top(ds, 7).map(([i, v]) => [D[i], money(v)])] };
      },
      ventas(a) {
        const r = rango(a), P = d.estado().products;
        return { titulo: 'Ventas: ' + r.texto, ...cortar(d.salesBetween(r.a, r.b).sort((x, y) => y.ts - x.ts).map(s => [`${dia(s.ts)} ${hora(s.ts)}`, money(s.total), `${METHODS[s.method].n}${s.customer ? ' a ' + persona(s.customer) : ''}: ${s.items.map(i => { const p = P.find(x => x.id === i.pid); return `${i.qty} ${p ? fullName(p) : 'producto quitado'}`; }).join(', ')}`]), 20) };
      },
      gastos(a) {
        const r = rango(a), l = enRango(d.estado().expenses, r);
        return { titulo: 'Gastos: ' + r.texto, ...cortar(l.map(g => [persona(g.concept), money(g.amount), dia(g.ts)]), 25), total: money(d.expensesBetween(r.a, r.b)) };
      },
      entradas_salidas(a) {
        const r = rango(a), P = d.estado().products;
        return { titulo: 'Entradas y salidas: ' + r.texto, ...cortar(enRango(d.estado().moves, r).map(m => { const p = P.find(x => x.id === m.pid); return [p ? fullName(p) : 'Producto quitado', `${m.type === 'in' ? 'entraron' : 'salieron'} ${m.qty}`, `${dia(m.ts)}${m.note ? ', ' + persona(m.note) : ''}`]; }), 25) };
      },
      calcular(a) {
        const e = String(a.expresion || '').replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/');
        const v = e.length <= 120 && /^[0-9+\-*/().]+$/.test(e) ? d.evalExpr(e) : null;
        if (v === null) throw new Error('No se pudo calcular: usa solo números y + - * / ( )');
        return { titulo: 'Cálculo', filas: [[e, String(Math.round(v * 100) / 100)]] };
      },
      abrir_pantalla(a) {
        if (!root.CaseritoComun.PANTALLAS.includes(a.pantalla)) throw new Error('Esa pantalla no existe');
        return { titulo: 'Botón mostrado', filas: [], boton: a.pantalla };
      },
    };
    return (nombre, args) => {
      if (!Object.prototype.hasOwnProperty.call(H, nombre)) return { error: 'Esa consulta no existe' };
      try { return H[nombre](args && typeof args === 'object' ? args : {}); } catch (e) { return { error: e.message }; }
    };
  }

  // ---- Los nombres de clientes no salen del celular: viajan como "Cliente 1" y se reponen al mostrar ----
  const COMUNES = new Set('los las del don dona señor senor señora senora sra sr vecino vecina casero casera profe doctor doctora tio tia mama papa hijo hija amigo amiga cliente clienta nuevo nueva esquina casa tienda para por con sin una uno que'.split(' '));
  function apodos(ventas, productos) {
    const nombres = [...new Set(ventas.map(s => (s.customer || '').trim()).filter(Boolean))];
    const deProducto = new Set(productos.flatMap(p => norm([p.name, p.brand, p.cat].join(' ')).split(/\s+/)));
    const por = new Map();                       // nombre sin tildes → "Cliente 1"
    const poner = (t, i) => { const k = norm(t), c = `Cliente ${i + 1}`; if (!(por.get(k) || '').split(' o ').includes(c)) por.set(k, por.has(k) ? por.get(k) + ' o ' + c : c); };
    const sirve = w => /^\p{L}{3,}$/u.test(w) && !deProducto.has(norm(w)) && !COMUNES.has(norm(w));
    // El nombre completo, y también sus partes ("rosa" de "Rosa Paz") si no son números, palabras comunes ni de productos
    nombres.forEach((n, i) => { const w = n.split(/\s+/); if (w.length > 1 ? /\p{L}{3}/u.test(n) : sirve(n)) poner(n, i); if (w.length > 1) w.filter(sirve).forEach(x => poner(x, i)); });
    const patron = n => [...n].map(c => ({ a: '[aá]', e: '[eé]', i: '[ií]', o: '[oó]', u: '[uúü]', n: '[nñ]' }[c] || escRe(c))).join('');
    const llaves = [...por.keys()].sort((a, b) => b.length - a.length);
    // Una sola pasada, para que un cambio no caiga sobre otro
    const re = llaves.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${llaves.map(patron).join('|')})(?![\\p{L}\\p{N}])`, 'giu') : null;
    const taparNombres = t => (re ? t.replace(re, m => por.get(norm(m)) || m) : t);
    // Teléfonos y DNI; las fechas y los montos se quedan
    const taparNumeros = t => t.replace(/\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|S\/\.? ?[\d.,]+|\+?\d(?:[ .-]?\d){6,}/gi, m => (/^\+?[\d .-]+$/.test(m) && !/^\d{4}-\d{2}-\d{2}$|^\d{1,2}-\d{1,2}-\d{2,4}$/.test(m) && m.split(/[ .-]/).every((x, i, l) => l.length === 1 || x.length <= 4) ? '[número]' : m));
    const ocultar = t => taparNumeros(taparNombres(String(t)));
    return {
      ocultar,
      nombra: t => taparNombres(String(t)) !== String(t),
      // Resultado de una consulta → lo que puede ver la IA: solo se toca lo marcado, nunca los montos
      paraIA: r => recorrer(r, t => t.replace(/\uE000([^\uE001]*)\uE001/g, (m, x) => { const i = nombres.indexOf(x.trim()); return i >= 0 ? `Cliente ${i + 1}` : ocultar(x); })),
      mostrar: t => String(t).replace(/cliente (\d+)/gi, (m, i) => nombres[i - 1] || m),
    };
  }

  root.CaseritoHerramientas = { crear, apodos, recorrer, sinMarcas };
})(window);
