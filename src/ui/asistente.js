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
    if (/semana|\b(7|siete) dias\b/.test(t)) return 'semana';
    return 'mes';
  }

  // Periodos que la app todavía no sabe calcular: mejor decirlo que contestar con otro periodo
  function periodoNoSoportado(texto) {
    const t = norm(texto);
    return /\b(pasad[oa]|anterior|ano|anual|anteayer|quincena|fin de semana|desde|en la (manana|tarde|noche)|esta (manana|tarde|noche))\b/.test(t) ||
      new RegExp('\\b(' + DIAS + '|' + MESES + ')\\b').test(t) || (/\bayer\b/.test(t) && /\bhoy\b/.test(t)) || /\b(?!7\b)\d+ dias\b/.test(t);
  }
  const FORMA_PAGO = /yape|yapea|plin|efectivo|tarjeta|transferencia|\bfiad/;

  // Qué orden (src/ia/ordenes.js) contesta la pregunta según las reglas; null si no la entienden.
  function entenderReglas(texto) {
    const t = norm(texto);
    // Otros temas que comparten palabras con los de la bodega: mejor no contestar que contestar otra cosa
    if (/\bquien gano\b|partido|loteria/.test(t) || pideCambio(t)) return null;
    // Gastos, pagos que uno hace, o lo vendido por una sola forma de pago: todavía no se calcula, y dar el total confunde
    if (/\bgast(e|o|os|amos|ado)\b|\bpag(o|ue|ar) (de|por|la|el)\b|\bya (me )?pago\b/.test(t)) return null;
    if (FORMA_PAGO.test(t) && /\b(hoy|ayer|semana)\b/.test(t)) return null;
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
  // "¿cuánto arroz vendí esta semana?", "¿cuánto me debe Ana?". Solo contesta si TODO lo que se nombró calza con los
  // datos ("leche condensada" no es "leche evaporada"). `buscarProductos` es de src/ui/voz.js. Devuelve:
  //   { tipo: 'stock' | 'precio' | 'vendido', pids }   { tipo: 'vendido', categoria }   { tipo: 'deuda', clientes, nombre }
  //   { tipo: 'no_encontrado', nombre }  nombra algo que no está en la lista: mejor decirlo que contestar por otro
  //   null  si no es una de estas preguntas
  const CORTESIA = 'don|dona|sra|sr|senora|senor|senorita|joven|vecin[oa]|tia|tio|casera|casero';
  const DIAS = 'lunes|martes|miercoles|jueves|viernes|sabado|domingo';
  const MESES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|setiembre|septiembre|octubre|noviembre|diciembre';
  const RELLENO = new RegExp('\\b(cuant[oa]s?|cual|que|es|son|el|la|los|las|lo|me|se|te|le|les|nos|a|al|en|de|del|mi|mis|como|si|ha|han|he|hay|tengo|tenemos|' +
    'queda|quedan|quedo|sobra|sobran|vendi|vendo|vendio|vendimos|vendido|vendida|vendidas|vendidos|vende|venden|vendiendo|gane|gano|ganado|gana|deja|dejan|' +
    'compro|cuesta|cuestan|costo|vale|valen|sale|salen|esta|estan|precio|precios|stock|unidad|unidades|total|todo|ahora|ahorita|hasta|todavia|aun|ya|' +
    'hoy|ayer|este|esta|semana|mes|ultimos|ultimas|dias?|por|para|cada|una|uno|un|caserito|dime|oye|hola|porfa|favor|tienda|bodega|negocio|' +
    'plata|dinero|soles|ganancia|venta|ventas|producto|productos|cosas|limpio|neto|fin|desde|manana|tarde|noche|pasad[oa]|anterior|ano|anteayer|quincena|' +
    DIAS + '|' + MESES + ')\\b', 'g');
  const ortografia = t => t.replace(/\bked/g, 'qued').replace(/\bdeve/g, 'debe').replace(/\be vendido\b/g, 'he vendido');
  const sinRelleno = t => t.replace(RELLENO, ' ').replace(/\s+/g, ' ').trim();

  function entenderDetalle(texto, { productos, clientes, buscarProductos }) {
    const t = ortografia(norm(texto).replace(/[¿?¡!]/g, ' ').replace(/[.,](?!\d)/g, ' ')).replace(/\s+/g, ' ').trim();
    if (/\bdeben?\b/.test(t)) {
      const dichas = sinRelleno(t.replace(/\b(deben?|algo|cuenta|fiado|fiados|deuda)\b/g, ' ').replace(new RegExp('\\b(' + CORTESIA + ')\\b', 'g'), ' ')).split(/[^a-z0-9ñ]+/).filter(Boolean);
      if (!dichas.length || /\b(quien|quienes|gente|mas|menos)\b/.test(t)) return null;
      // Cada palabra dicha tiene que estar en el nombre: "Carmen López" no es "Sra. Carmen"
      const hallados = clientes.filter(c => { const p = norm(c).split(/[^a-z0-9ñ]+/); return dichas.every(w => p.includes(w)); });
      return { tipo: 'deuda', clientes: hallados, nombre: dichas.join(' ') };
    }
    const tipo = /\b(por cada|cada un[oa]|por unidad)\b/.test(t) && /\b(gan|dej|cuest|vend)/.test(t) ? 'precio'
      : /\b(vendi|vendimos|vendid[oa]s?|vendio|gane|ganado|gano|gana|dejan?)\b/.test(t) ? 'vendido'
        : /\b(precio|a cuanto|a como|cuestan?|valen?|cuanto salen?)\b/.test(t) ? 'precio'
          : /\b(quedan?|sobran?|stock|tengo|hay)\b/.test(t) && (/\b(cuant[oa]s?|quedan?|sobran?|stock)\b/.test(t) || /^(hay|tengo)\b/.test(t)) ? 'stock' : null;
    if (!tipo || /\b(mas|menos|mejor|peor)\b/.test(t)) return null;
    // "por Yape": la cuenta por producto no separa formas de pago
    if (tipo === 'vendido' && FORMA_PAGO.test(t)) return null;
    const nombre = sinRelleno(t);
    if (!/[a-z]/.test(nombre)) return null;
    if (tipo === 'vendido') {
      const plural = w => w.replace(/s$/, '');
      const categoria = productos.map(p => p.cat).find(c => c && plural(norm(c)) === plural(nombre));
      if (categoria) return { tipo, categoria };
    }
    const pids = buscarProductos(nombre, productos);
    if (pids.length) return { tipo, pids };
    const general = entenderReglas(t);
    if (general ? !['ventas_hoy', 'ganancia', 'reponer'].includes(general) : tipo === 'vendido' || /\b(plata|dinero)\b/.test(t)) return null;
    return { tipo: 'no_encontrado', nombre };
  }
  // Pide borrar o cambiar algo: el asistente solo contesta preguntas
  const pideCambio = texto => /\b(borra|borrar|borrame|elimina|eliminar|anula|anular)\b/.test(norm(texto));
  // ¿Lleva el nombre de un cliente? Entonces no sale del celular, ni con la IA activada
  function nombraCliente(texto, clientes) {
    const dichas = new Set(norm(texto).split(/[^a-z0-9ñ]+/));
    return clientes.some(c => norm(c).split(/[^a-z0-9ñ]+/).some(w => w.length > 2 && !new RegExp('^(' + CORTESIA + '|del|los|las)$').test(w) && dichas.has(w)));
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

  const api = { norm, charla, entenderCalculo, calcularGanancia, periodo, periodoNoSoportado, entenderReglas, entenderDetalle, pideCambio, nombraCliente };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CaseritoAsistente = api;
})(typeof window !== 'undefined' ? window : globalThis);
