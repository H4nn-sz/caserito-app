/* Venta por voz: convierte lo que dice el bodeguero en una canasta.
   Ejemplo: "dos Inca Kola de litro y un sol de pan, Yape"
     → 2 × Inca Kola 1 L, 5 × Pan francés, método Yape.

   No escucha nada por sí solo: recibe el TEXTO (que la app obtiene solo mientras el
   bodeguero aprieta el botón) y la lista de productos de su bodega. No usa internet.

   API:  CaseritoVoz.interpretar(texto, productos, { populares }) →
         { items: [{ pid, qty, frase, alternativas: [pid], dudoso }], metodo, cliente, noEntendi: [frase] }
*/
(function (root) {
  'use strict';

  // ---------- Texto ----------
  function norm(t) {
    return String(t || '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/(\d),(\d)/g, '$1.$2')          // 1,5 → 1.5
      .replace(/[¿?¡!;:"“”()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const NUM = {
    un: 1, uno: 1, una: 1, unito: 1, unita: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7,
    ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, par: 2,
  };
  const ML_PALABRAS = [
    ['trescientos cincuenta y cinco', 355], ['seiscientos veinticinco', 625], ['setecientos cincuenta', 750],
    ['cuatrocientos cincuenta', 450], ['trescientos', 300], ['cuatrocientos', 400], ['quinientos', 500],
    ['seiscientos', 600], ['setecientos', 700],
  ];
  const LITROS_PALABRAS = { un: 1, uno: 1, dos: 2, tres: 3, cuatro: 4 };

  // "con gas" y "sin gas" distinguen un agua de otra: se tratan como una sola palabra
  const conSinGas = t => t.replace(/\b(con|sin) gas\b/g, '$1gas');

  // Pasa todos los tamaños a una sola marca: "1500ml", "1000g"
  function tamanos(t) {
    t = t.replace(/\b(\d+(?:\.\d+)?)\s*(?:litros?|lts?|l)\b(\s+y\s+(?:medio|cuarto))?/g, (_, n, extra) =>
      ` ${Math.round((+n + (extra ? (/medio/.test(extra) ? 0.5 : 0.25) : 0)) * 1000)}ml `);
    t = t.replace(/\b(un|uno|dos|tres|cuatro)\s+litros?(\s+y\s+(?:medio|cuarto))?/g, (_, w, extra) =>
      ` ${Math.round((LITROS_PALABRAS[w] + (extra ? (/medio/.test(extra) ? 0.5 : 0.25) : 0)) * 1000)}ml `);
    t = t.replace(/\blitro\s+y\s+medio\b/g, ' 1500ml ');
    t = t.replace(/\b(?:un\s+)?medio\s+litro\b/g, ' 500ml ');
    t = t.replace(/\blitro\b/g, ' 1000ml ');
    t = t.replace(/\b(\d+)\s*(?:ml|mililitros?)\b/g, ' $1ml ');
    for (const [w, n] of ML_PALABRAS) t = t.replace(new RegExp('\\b' + w + '\\b(\\s+(ml|mililitros?))?', 'g'), ` ${n}ml `);
    t = t.replace(/\b(\d+(?:\.\d+)?)\s*(?:kilos?|kg|kilogramos?)\b/g, (_, n) => ` ${Math.round(+n * 1000)}g `);
    t = t.replace(/\b(?:un\s+)?kilo\b/g, ' 1000g ');
    t = t.replace(/\b(?:un\s+)?medio\s+kilo\b/g, ' 500g ');
    t = t.replace(/\b(\d+)\s*(?:g|gr|gramos?)\b/g, ' $1g ');
    t = conSinGas(t);
    return t.replace(/\s+/g, ' ').trim();
  }

  // ---------- Pago y cliente ----------
  const PAGOS = [
    ['fiado', /\b(?:fiado|fiao|fiamelo|me lo fias|apuntame(?:lo)?|apuntalo|anotame(?:lo)?|anotalo|a cuenta|al cuaderno)\b/],
    ['yape', /\b(?:por |con )?(?:yape|yap|yapea|yapeo|yapeado|yapear|yapee)\b/],
    ['plin', /\b(?:por |con )?(?:plin|plinea|plineo)\b/],
    ['efectivo', /\b(?:en |con )?(?:efectivo|cash|al contado|sencillo|en billete|en monedas)\b/],
  ];
  const TRATO = '(?:la |el )?(?:senora |senor |sra |sr |don |dona |vecina |vecino |joven |tia |tio |sto |seno )?';

  function pagoYCliente(t) {
    let metodo = null, cliente = null;
    for (const [m, re] of PAGOS) {
      if (re.test(t)) { metodo = metodo || m; t = t.replace(re, ' , '); }
    }
    if (metodo === 'fiado') {
      // "fiado a la señora Carmen", "para don Lucho"
      const re = new RegExp('(?:^|\\s|,)(?:a|para)\\s+' + TRATO + '([a-z]+(?:\\s+[a-z]+)?)\\s*(?:,|$)');
      const m = t.match(re);
      if (m && !STOP.has(m[1].split(' ')[0])) {
        cliente = m[0].replace(/^[\s,]*(?:a|para)\s+/, '').replace(/[\s,]+$/, '').replace(/^(?:la|el)\s+/, '');
        cliente = cliente.replace(/\b\w/g, c => c.toUpperCase()).replace(/\bSenora\b/, 'Sra.').replace(/\bSenor\b/, 'Sr.').replace(/\bDona\b/, 'Doña');
        t = t.replace(m[0], ' , ');
      }
    }
    return { t, metodo, cliente };
  }

  // ---------- Productos ----------
  const STOP = new Set(['dame', 'deme', 'deme', 'quiero', 'queria', 'me', 'da', 'das', 'das', 'pasame', 'paseme', 'regalame',
    'porfa', 'por', 'favor', 'nomas', 'nada', 'mas', 'tambien', 'ademas', 'casero', 'caserito', 'casera', 'caserita',
    'de', 'del', 'la', 'el', 'los', 'las', 'unos', 'unas', 'a', 'al', 'y', 'e', 'con', 'que', 'sea', 'esa', 'ese',
    'gaseosa', 'gaseosita', 'gaseositas', 'gaseosas', 'botella', 'botellita', 'nada', 'ahi', 'pe', 'pues', 'ya', 'oe',
    'senora', 'senor', 'vecino', 'vecina', 'cuanto', 'es', 'son', 'total', 'cobra', 'cobrame', 'cobrar', 'en', 'para']);
  // Cómo dice la gente → palabras del nombre del producto
  const SINONIMOS = {
    inka: 'inca', incakola: 'inca kola', inkakola: 'inca kola', amarilla: 'inca kola', amarillita: 'inca kola',
    coca: 'coca cola', cocacola: 'coca cola', koka: 'coca cola', cocacolita: 'coca cola',
    seven: '7up', sevenup: '7up', 'siete up': '7up', '7 up': '7up', sprit: 'sprite', espray: 'sprite',
    pecsi: 'pepsi', inglesa: 'kola inglesa', kr: 'kola real', guaranita: 'guarana', bic: 'big',
    agüita: 'agua', aguita: 'agua', panes: 'pan', pancito: 'pan', panecitos: 'pan', huevos: 'huevo', huevito: 'huevo',
    galleta: 'galletas', galletita: 'galletas', galletitas: 'galletas', chela: 'cerveza', chelas: 'cerveza',
    cervezas: 'cerveza', caramelo: 'caramelos', velas: 'velas', vela: 'velas', papitas: 'papitas', papita: 'papitas',
    lata: 'lata', latita: 'lata', latas: 'lata', zero: 'sin azucar', light: 'sin azucar', diet: 'sin azucar',
    lechita: 'leche', tarro: 'tarro', aceitito: 'aceite', azuquitar: 'azucar', azucarcita: 'azucar', arrocito: 'arroz',
    // Lo que el reconocedor de voz escribe mal (visto en pruebas con Chrome y Whisper)
    'unica cola': 'inca kola', 'unica kola': 'inca kola', 'inca cola': 'inca kola', 'enca cola': 'inca kola', 'inka cola': 'inca kola',
    unica: 'inca', enca: 'inca', pinsen: 'pilsen', pilsner: 'pilsen', esprite: 'sprite', esprit: 'sprite', esprait: 'sprite',
    vincola: 'big cola', bigcola: 'big cola', 'vig cola': 'big cola', 'bic cola': 'big cola', guarana: 'guarana',
  };
  const SIN_MARCA = new Set(['ml', 'g', 'l', 'kg', 'unidad', 'paquete', 'bolsa', 'x2']);

  function tamanoProducto(p) {
    const t = norm(`${p.name || ''} ${p.size || ''}`);
    let m = t.match(/(\d+(?:\.\d+)?)\s*(ml|l|kg|g)\b/);
    if (!m) return null;
    const n = +m[1];
    return m[2] === 'ml' ? { v: n, u: 'ml' } : m[2] === 'l' ? { v: Math.round(n * 1000), u: 'ml' }
      : m[2] === 'kg' ? { v: Math.round(n * 1000), u: 'g' } : { v: n, u: 'g' };
  }

  function palabrasProducto(p) {
    const t = conSinGas(norm(`${p.brand || ''} ${p.name || ''}`)).replace(/[^a-z0-9ñ' ]/g, ' ')
      .replace(/\b\d+(?:\.\d+)?\s*(ml|l|kg|g)\b/g, ' ');
    const marca = new Set(norm(p.brand || '').replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean));
    const todas = new Set(t.split(/\s+/).filter(w => w && !STOP.has(w) && !SIN_MARCA.has(w)));
    const envase = /\b(bidon|caja)\b/.exec(norm(p.sku || '').replace(/-/g, ' '));     // el envase solo está en el código del catálogo
    if (envase) todas.add(envase[1]);
    return { marca, todas, sinAzucar: /sin azucar|zero/.test(t) };
  }

  function expandir(tokens) {
    // Une pares de palabras ("inca kola", "siete up") y aplica sinónimos
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const par = tokens[i] + ' ' + (tokens[i + 1] || '');
      if (SINONIMOS[par]) { out.push(...SINONIMOS[par].split(' ')); i++; continue; }
      const s = SINONIMOS[tokens[i]];
      out.push(...(s ? s.split(' ') : [tokens[i]]));
    }
    return out;
  }

  // Un pedazo de la frase → { qty, palabras, ml, g, soles, banderas }
  function leerPedazo(txt) {
    let tokens = txt.split(' ').filter(Boolean);
    let qty = null, soles = null, ml = null, g = null;
    const fl = { lata: false, personal: false, sinAzucar: false, chica: false, grande: false };
    // "un sol de pan", "dos soles de pan", "S/ 2 de pan"
    const ms = txt.match(/^(?:s\/\s*)?(\d+(?:\.\d+)?|un|uno|dos|tres|cuatro|cinco|diez)\s+(?:sol|soles|lucas?)\s+(?:de\s+)?(.*)$/);
    if (ms) { soles = NUM[ms[1]] || +ms[1]; tokens = ms[2].split(' ').filter(Boolean); }
    if (/\bmedia docena\b/.test(txt)) { qty = 6; tokens = tokens.filter(w => w !== 'media' && w !== 'docena'); }
    else if (/\bdocena\b/.test(txt)) { qty = 12; tokens = tokens.filter(w => w !== 'docena' && w !== 'una'); }
    const resto = [];
    tokens.forEach((w, i) => {
      let m;
      if ((m = w.match(/^(\d+)ml$/))) { ml = +m[1]; return; }
      if ((m = w.match(/^(\d+)g$/))) { g = +m[1]; return; }
      if (qty === null && soles === null && resto.length === 0 && (NUM[w] || /^\d+$/.test(w))) {
        const n = NUM[w] || +w;
        if (n < 100) { qty = n; return; }
      }
      if (/^\d+(\.\d+)?$/.test(w)) {
        const n = +w;
        if (n >= 100) { ml = n; return; }                 // "inca kola 600"
        if (n <= 3.5) { ml = Math.round(n * 1000); return; } // "coca 1.5", "inca 3"
      }
      if (w === 'lata' || w === 'latita' || w === 'latas') { fl.lata = true; return; }
      if (w === 'personal' || w === 'personales') { fl.personal = true; return; }
      if (w === 'chica' || w === 'chiquita' || w === 'pequena') { fl.chica = true; return; }
      if (w === 'grande' || w === 'familiar' || w === 'grandota') { fl.grande = true; return; }
      if (w === 'sin' && tokens[i + 1] === 'azucar') { fl.sinAzucar = true; return; }
      if (w === 'azucar' && tokens[i - 1] === 'sin') return;
      if (['zero', 'light', 'diet'].includes(w)) { fl.sinAzucar = true; return; }
      resto.push(w);
    });
    const palabras = expandir(resto.filter(w => !STOP.has(w)));
    return { qty, soles, ml, g, fl, palabras };
  }

  // Parte la frase en pedidos: por comas, "y", "más", o cuando empieza una nueva cantidad
  function partir(t) {
    const gruesos = t.split(/\s*(?:,|\by\b|\bmas\b|\bademas\b|\btambien\b|\bluego\b)\s*/).filter(s => s.trim());
    const out = [];
    for (const g of gruesos) {
      const w = g.split(' ');
      let actual = [];
      w.forEach((x, i) => {
        const esCantidad = (NUM[x] && x !== 'par') || (/^\d+$/.test(x) && +x < 100);
        const yaTieneProducto = actual.some(y => !NUM[y] && !/^\d/.test(y) && !STOP.has(y));
        // "inca 3" es tamaño (3 L), no una cantidad nueva: solo parte si después viene otra palabra
        const sigue = w[i + 1] && !/^\d/.test(w[i + 1]);
        if (esCantidad && yaTieneProducto && sigue) { out.push(actual.join(' ')); actual = []; }
        actual.push(x);
      });
      if (actual.length) out.push(actual.join(' '));
    }
    return out.map(s => s.trim()).filter(Boolean);
  }

  const calza = (w, info) => info.marca.has(w) || info.todas.has(w) ||
    (w.length > 3 && [...info.todas].some(x => x.length > 3 && Math.abs(x.length - w.length) <= 2 && (x.startsWith(w) || w.startsWith(x))));
  const mlCerca = (a, b) => Math.abs(a - b) / b <= 0.05;      // 3 L ≈ 3.03 L

  /* Para preguntas ("¿cuánta San Luis con gas me queda?"): TODOS los productos que cumplen TODO lo que se dijo.
     Al revés que al dictar, aquí no se elige "el más parecido": si una palabra no calza con ninguno, devuelve []. */
  function buscarProductos(texto, productos) {
    const indice = productos.map(p => ({ p, info: palabrasProducto(p), tam: tamanoProducto(p) }));
    const t = tamanos(norm(texto).replace(/\b(?:7|siete|seven)\s*-?\s*up\b/g, '7up').replace(/[.,](?!\d)/g, ' '));
    const hallados = new Set();
    for (const parte of t.split(/\s+y\s+|^y\s+|\s+y$/)) {
      const ped = leerPedazo(parte.trim());
      if (!ped.palabras.length) continue;
      const estos = indice.filter(({ info, tam }) => ped.palabras.every(w => calza(w, info)) &&
        (!ped.fl.sinAzucar || info.sinAzucar) &&
        (!ped.ml || (tam && tam.u === 'ml' && mlCerca(tam.v, ped.ml))) && (!ped.g || (tam && tam.u === 'g' && mlCerca(tam.v, ped.g))) &&
        (!ped.fl.lata || info.todas.has('lata') || (tam && tam.u === 'ml' && tam.v >= 300 && tam.v <= 355)) &&
        (!ped.fl.personal || (tam && tam.u === 'ml' && tam.v >= 300 && tam.v <= 625)) &&
        (!ped.fl.chica || (tam && tam.u === 'ml' && tam.v <= 450)) && (!ped.fl.grande || (tam && tam.u === 'ml' && tam.v >= 2000)));
      if (!estos.length) return [];
      estos.forEach(x => hallados.add(x.p.id));
    }
    return productos.filter(p => hallados.has(p.id)).map(p => p.id);
  }

  function puntuar(ped, p, info, tam, populares, maxPop) {
    let marca = 0, nombre = 0;
    for (const w of ped.palabras) {
      if (info.marca.has(w)) marca++;
      else if (info.todas.has(w)) nombre++;
      else if (w.length > 3 && [...info.todas].some(x => x.length > 3 && (x.startsWith(w) || w.startsWith(x)))) nombre += 0.6;
    }
    if (!marca && !nombre) return null;
    let s = marca * 3 + nombre * 2;
    // tamaño
    const pedido = ped.ml ? { v: ped.ml, u: 'ml' } : ped.g ? { v: ped.g, u: 'g' } : null;
    if (pedido) {
      if (!tam || tam.u !== pedido.u) s -= 3;
      else if (tam.v === pedido.v) s += 5;
      else if (Math.abs(tam.v - pedido.v) / pedido.v <= 0.05) s += 4;  // 3 L ≈ 3.03 L
      else s -= 6;
    } else if (tam && tam.u === 'ml') {
      if (ped.fl.lata) s += (tam.v >= 300 && tam.v <= 355) ? 3 : -3;
      if (ped.fl.personal) s += (tam.v >= 300 && tam.v <= 625) ? 2 : -3;
      if (ped.fl.chica) s += tam.v <= 450 ? 2 : -2;
      if (ped.fl.grande) s += tam.v >= 2000 ? 2 : -2;
    }
    // pidió con gas (o sin gas) y este es lo contrario
    if ((ped.palabras.includes('congas') && info.todas.has('singas')) || (ped.palabras.includes('singas') && info.todas.has('congas'))) s -= 4;
    s += ped.fl.sinAzucar ? (info.sinAzucar ? 3 : -3) : (info.sinAzucar ? -1.5 : 0);
    // "un sol de pan": tiene que alcanzar para al menos una unidad
    if (ped.soles) s += p.price <= ped.soles ? 1 : -2;
    // a igualdad, el que más se vende
    s += maxPop ? 0.9 * (populares[p.id] || 0) / maxPop : 0;
    return s;
  }

  function interpretar(texto, productos, opciones = {}) {
    const populares = opciones.populares || {};
    const maxPop = Math.max(0, ...Object.values(populares));
    // "7 Up" lleva un número en el nombre: se une antes de leer cantidades
    let t = norm(texto).replace(/\b(?:7|siete|seven)\s*-?\s*up\b/g, '7up')
      // Whisper pone puntos y signos: se vuelven pausas (sin tocar decimales como 1.5)
      .replace(/(?<!\d)\.|\.(?!\d)/g, ',').replace(/[¿?¡!;:]/g, ',');
    t = tamanos(t);
    const pc = pagoYCliente(t);
    t = pc.t;
    const indice = (productos || []).map(p => ({ p, info: palabrasProducto(p), tam: tamanoProducto(p) }));
    const items = [], noEntendi = [];

    for (const frase of partir(t)) {
      const ped = leerPedazo(frase);
      if (!ped.palabras.length) {
        // solo un tamaño o cantidad suelta ("y una de litro"): se aplica a la marca anterior
        const prev = items[items.length - 1];
        if (prev && (ped.ml || ped.g)) {
          const base = indice.find(x => x.p.id === prev.pid);
          ped.palabras = [...base.info.marca].length ? [...base.info.marca] : [...base.info.todas];
        } else {
          if (frase.replace(/\b(\d+|un|una|uno)\b/g, '').trim()) noEntendi.push(frase);
          continue;
        }
      }
      const puntos = indice.map(x => ({ x, s: puntuar(ped, x.p, x.info, x.tam, populares, maxPop) }))
        .filter(r => r.s !== null && r.s > 0).sort((a, b) => b.s - a.s);
      if (!puntos.length) { noEntendi.push(frase); continue; }
      const mejor = puntos[0].x.p;
      let qty = ped.qty || 1;
      if (ped.soles && mejor.price > 0) qty = Math.max(1, Math.round(ped.soles / mejor.price));
      const dudoso = (puntos.length > 1 && puntos[0].s - puntos[1].s < 1.5)
        || ped.palabras.some(w => !calza(w, puntos[0].x.info));     // dijo algo que este producto no tiene: que lo confirme
      items.push({ pid: mejor.id, qty, frase, alternativas: puntos.slice(1, 6).map(r => r.x.p.id), dudoso });
    }
    // Junta repetidos
    const juntos = [];
    for (const it of items) {
      const ya = juntos.find(j => j.pid === it.pid);
      if (ya) ya.qty += it.qty; else juntos.push(it);
    }
    return { items: juntos, metodo: pc.metodo, cliente: pc.cliente, noEntendi, texto: String(texto || '') };
  }

  // Varias versiones de lo que oyó el reconocedor: se queda con la que mejor se entiende
  function mejorDe(textos, productos, opciones) {
    let mejor = null;
    for (const t of textos) {
      const r = interpretar(t, productos, opciones);
      const nota = r.items.length * 2 - r.noEntendi.length - r.items.filter(i => i.dudoso).length * 0.5;
      if (!mejor || nota > mejor.nota) mejor = { r, nota };
    }
    return mejor ? mejor.r : interpretar('', productos, opciones);
  }

  const api = { interpretar, mejorDe, buscarProductos, _norm: norm, _tamanos: tamanos };
  root.CaseritoVoz = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
