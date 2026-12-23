// Entiende preguntas de cálculo del bodeguero ("si vendo 3 galletas a 1 sol y me cuesta 2 soles, ¿cuánto gano?")
// y el periodo de una pregunta ("hoy", "esta semana"). Todo son reglas: los números salen de la cuenta, nunca se inventan.
(function (root) {
  'use strict';

  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

  const PAL = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15,
    veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, medio: 0.5, media: 0.5 };
  const NUM = '(\\d+(?:[.,]\\d{1,2})?|' + Object.keys(PAL).sort((a, b) => b.length - a.length).join('|') + ')';
  const aNum = t => (t in PAL ? PAL[t] : parseFloat(String(t).replace(',', '.')));
  // "1 sol", "2 soles", "S/ 2.50", "50 céntimos", "1 sol con 50"; sin unidad se entiende en soles
  const MONTO = '(?:s/\\s*)?' + NUM + '(?:\\s*(?:(soles|sol)(?:\\s*(?:con|y)?\\s*(\\d{2})\\b)?|(centimos|centimo|centavos|cts)))?';
  const valor = m => {                      // m = [n, unidadSol, centavos, unidadCts] desde el índice 1 de la coincidencia
    const n = aNum(m[1]);
    if (m[4]) return n / 100;
    return n + (m[3] ? parseInt(m[3], 10) / 100 : 0);
  };
  const buscar = (t, antes) => {
    const r = new RegExp(antes + '\\s*' + MONTO).exec(t);
    return r ? { valor: valor(r), fin: r.index + r[0].length } : null;
  };

  // Devuelve null si no es una pregunta de cálculo. Si falta un dato, lo dice en `faltan`.
  function entenderCalculo(texto) {
    const t = norm(texto);
    if (!/(cuest|costo|compro|compre|me sale|me salen|pago por|pague)/.test(t) && !/(vend|cobr)/.test(t)) return null;
    if (!/\d|\b(un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce|veinte|medio|media)\b/.test(t)) return null;
    const pideGanancia = /(cuanto gano|cuanto me queda|cuanto saco|gano|ganancia|pierdo|perdida)/.test(t);
    const habla = /(cuest|costo|compro|compre|me sale|me salen|pago por|pague|vend|cobr|precio)/.test(t);
    if (!pideGanancia || !habla) return null;

    const q = new RegExp('\\b(?:vendo|vendi|vender|vendiendo|venda|vendan)\\s+(?:unas\\s+|unos\\s+|como\\s+)?' + NUM + '\\b').exec(t);
    const cantidad = q ? aNum(q[1]) : null;
    const desde = q ? t.slice(q.index + q[0].length) : t;
    // el precio va después de "a", "por" o "cobro"
    const pr = buscar(desde, '\\b(?:a|por|en|cobro|cobrando)');
    const co = buscar(t, '\\b(?:cuesta|cuestan|costo|costó|cuesto|compro|compre|me sale|me salen|pago por|pague)(?:\\s+(?:a|en|por|de))?');
    const faltan = [];
    if (!pr) faltan.push('precio');
    if (!co) faltan.push('costo');
    return { cantidad: cantidad || 1, cantidadDicha: cantidad != null, precio: pr ? pr.valor : null, costo: co ? co.valor : null, faltan };
  }

  const aCent = v => Math.round(v * 100);
  // Todo en céntimos enteros
  function calcularGanancia({ cantidad, precio, costo }) {
    const pu = aCent(precio), cu = aCent(costo);
    const unidad = pu - cu;
    const total = unidad * cantidad;
    return {
      ventas: (pu * cantidad) / 100, costos: (cu * cantidad) / 100, ganancia: total / 100, gananciaUnidad: unidad / 100,
      margen: pu > 0 ? unidad / pu : 0,                        // sobre lo que cobras
      precioEmpate: costo,                                       // cobrando menos que esto, pierdes
      precioSugerido: Math.ceil(cu * 1.25) / 100,                // para ganar 25 % sobre el costo
      // si el costo dicho fuera de todas juntas (no por unidad)
      siCostoEsTotal: cantidad > 1 ? (pu * cantidad - cu) / 100 : null,
    };
  }

  // Periodo de la pregunta: 'hoy', 'ayer', 'semana' o 'mes' (si no dice nada, el mes)
  function periodo(texto) {
    const t = norm(texto);
    if (/\bayer\b/.test(t)) return 'ayer';
    if (/\bhoy\b/.test(t)) return 'hoy';
    if (/semana/.test(t)) return 'semana';
    return 'mes';
  }

  // Periodos que la app todavía no sabe calcular: mejor decirlo que contestar con otro periodo
  const periodoNoSoportado = texto => /\b(pasad[oa]|anterior|ano|anual|anteayer|quincena|enero|febrero|marzo|abril|mayo|junio|julio|agosto|setiembre|septiembre|octubre|noviembre|diciembre)\b/.test(norm(texto));

  // Qué orden (src/ia/ordenes.js) contesta la pregunta según las reglas; null si no la entienden.
  function entenderReglas(texto) {
    const t = norm(texto);
    // Otros temas que comparten palabras con los de la bodega: mejor no contestar que contestar otra cosa
    if (/\bquien gano\b|partido|loteria|\b(borra|borrar|elimina|eliminar)\b/.test(t)) return null;
    // Frases completas primero: "vender más" pide consejos, "falta cobrar" pide fiados
    if (/\bcomo (hago|puedo|hacer|le hago)\b.*(vend|compr|gan|mejor)/.test(t)) return 'consejos';
    if (/\bme (deb|estan deb|falta(n)? (por )?cobrar)|\b(debiendo|por cobrar|falta cobrar)\b|\bno (me )?(ha|han) pagado\b|\b(plata|dinero)\b.*\ben la calle\b/.test(t)) return 'fiados';
    if (/(menos|lento|no se vende|peor)|\bparad[oa]s?\b|estancad|\bno (sale|salen|se mueve|se mueven)\b|\bnadie (me )?(lleva|compra|pide)\b/.test(t)) return 'menos_vendido';
    if (/\bhoras?\b|\bcuando (vendo|se vende) mas\b|\bmomento del dia\b/.test(t)) return 'horas_fuertes';   // "a qué hora vendo más" no pide productos
    if (/(mas|top|mejor).*(vend)|vend.*(mas)|popular|\bestrella\b|\bmas (sale|salen|piden|llevan|compran)\b/.test(t)) return 'mas_vendido';
    if (/(repon|comprar|acab|stock|falta|pedido|mayorista|surtir|abastec)|\b(terminando|por terminar)\b|\bque (llevo|traigo)\b/.test(t)) return 'reponer';
    if (/(gan|utilidad)|\b(me quedo|queda) limpi|\bcomo (me fue|me ha ido|me va|va (el|mi) negocio)\b/.test(t)) return 'ganancia';
    if (/hoy|\blo que va del dia\b/.test(t)) return 'ventas_hoy';
    if (/(hora|cuando)/.test(t)) return 'horas_fuertes';
    if (/(debe|fiad|cobrar|deuda)/.test(t)) return 'fiados';
    if (/(yape|plin|efectivo|billetera|billete|pago|pagan)|\bme paga\b/.test(t)) return 'formas_pago';
    if (/(consejo|recomend|tip|ayuda|mejorar)/.test(t)) return 'consejos';
    return null;
  }

  // Preguntas sobre UN producto o UN cliente: "¿cuánta Inca Kola de litro me queda?", "¿a cuánto vendo el arroz?",
  // "¿cuánto arroz vendí esta semana?", "¿cuánto me debe Ana?". Solo contesta si reconoce el nombre en los datos;
  // si no, devuelve null y siguen las reglas generales. `interpretar` es el de Dictar venta (src/ui/voz.js).
  const PALABRAS_PREGUNTA = /\b(cuant[oa]s?|cual|que|es|el|la|los|las|me|se|te|le|lo|a|en|mi|mis|tengo|tenemos|hay|queda|quedan|quedo|vendi|vendo|vendio|vendimos|vendido|vendida|vende|venden|he|ha|gane|gano|ganado|gana|deja|cuesta|cuestan|costo|vale|valen|esta|estan|precio|precios|stock|unidades|hoy|ayer|este|esta|semana|mes|ultimos|dias|todavia|aun|ya|caserito|dime|oye|y|con|por|del|tienda|bodega)\b/g;
  function entenderDetalle(texto, { productos, clientes, interpretar }) {
    const t = norm(texto).replace(/[¿?¡!]/g, ' ').replace(/\s+/g, ' ').trim();
    if (/\bdeb(e|en)\b/.test(t)) {
      const palabras = new Set(t.split(/[^a-z0-9ñ]+/));
      // Todas las palabras del nombre, o el nombre de pila si nadie más se llama así
      const partes = clientes.map(c => ({ c, p: norm(c).split(/[^a-z0-9ñ]+/).filter(w => w.length > 2 && !/^(don|dona|sra|senora|senor)$/.test(w)) })).filter(x => x.p.length);
      const completos = partes.filter(x => x.p.every(w => palabras.has(w)));
      const hallados = completos.length ? completos : partes.filter(x => palabras.has(x.p[0]));
      return hallados.length ? { tipo: 'deuda', clientes: hallados.map(x => x.c) } : null;
    }
    const tipo = /\b(vendi|vendimos|vendido|vendida|se vendio|gane|ganado|gano|gana|deja)\b/.test(t) ? 'vendido'
      : /\b(precio|a cuanto|cuesta|cuestan|vale|valen)\b/.test(t) ? 'precio'
        : /\b(queda|quedan|stock|tengo|hay)\b/.test(t) && /\b(cuant[oa]s?|queda|quedan|stock)\b/.test(t) ? 'stock' : null;
    if (!tipo || /\b(mas|menos|mejor|peor)\b/.test(t)) return null;
    const nombre = t.replace(PALABRAS_PREGUNTA, ' ').replace(/\s+/g, ' ').trim();
    if (!nombre) return null;
    const r = interpretar(nombre, productos);
    if (r.items.length !== 1 || r.noEntendi.length) return null;
    const it = r.items[0];
    return { tipo, pids: it.dudoso ? [it.pid, ...it.alternativas] : [it.pid] };
  }

  // Saludos y conversación básica: solo si el mensaje es eso y nada más ("hola, cuánto gané" sigue siendo una pregunta)
  const SALUDO = '(?:hola+|holi|hey|buenas|buenos dias|buen dia|buenas tardes|buenas noches|que tal|como estas|como vas|caserito)';
  const CHARLA = {
    saludo: new RegExp('^' + SALUDO + '(?: ' + SALUDO + ')*$'),
    gracias: /^(?:ok |ya |listo |genial |perfecto )?(?:muchas |mil )?gracias(?: caserito)?$/,
    despedida: /^(?:chau|chao|adios|hasta luego|hasta manana|nos vemos)(?: caserito)?$/,
    capacidades: /^(?:(?:hola|oye) )?(?:que (?:puedes|sabes) hacer|en que (?:me )?(?:puedes )?ayud\w*|quien eres|como funcionas|para que sirves)$/,
  };
  function charla(texto) {
    const t = norm(texto).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    return Object.keys(CHARLA).find(k => CHARLA[k].test(t)) || null;
  }

  const api = { norm, charla, entenderCalculo, calcularGanancia, periodo, periodoNoSoportado, entenderReglas, entenderDetalle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CaseritoAsistente = api;
})(typeof window !== 'undefined' ? window : globalThis);
