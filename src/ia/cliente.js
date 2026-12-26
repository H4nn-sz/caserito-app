// Conexión del asistente con la IA (server/). Apagada de fábrica: se activa en Ajustes, aceptando qué se envía.
// Aquí no hay claves de ninguna IA: esas viven en el servidor.
(function (root) {
  'use strict';

  const LLAVE = 'caserito_ia';          // preferencia de este celular, fuera de la copia de seguridad

  function config() {
    try {
      const c = JSON.parse(root.localStorage.getItem(LLAVE)) || {};
      return { url: String(c.url || ''), codigo: String(c.codigo || ''), acepto: c.acepto === true };
    } catch (e) { return { url: '', codigo: '', acepto: false }; }
  }

  // Solo https; http se permite únicamente para probar en la misma computadora
  const urlValida = u => /^https:\/\/[^\s]+$/i.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[^\s]*)?$/i.test(u);

  function guardar(url, codigo, acepto) {
    const u = String(url || '').trim().replace(/\/+$/, '');
    if (u && !urlValida(u)) return false;
    root.localStorage.setItem(LLAVE, JSON.stringify({ url: u, codigo: String(codigo || '').trim(), acepto: !!acepto }));
    return true;
  }

  const activa = () => { const c = config(); return c.acepto && urlValida(c.url); };

  async function pedir(cuerpo, espera) {
    const c = config(), corte = new AbortController(), reloj = setTimeout(() => corte.abort(), espera);
    try {
      const r = await fetch(c.url + '/conversar', { method: 'POST', signal: corte.signal, headers: { 'content-type': 'application/json', 'x-caserito-codigo': c.codigo }, body: JSON.stringify(cuerpo) });
      if (r.ok) return await r.json();
      const e = await r.json().catch(() => ({}));
      return { error: r.status === 429 ? 'cupo' : r.status === 401 ? 'codigo' : e.error === 'sin buscador' ? 'buscador' : 'red' };
    } catch (e) { return { error: 'red' }; } finally { clearTimeout(reloj); }
  }

  // La IA pide datos, la app los busca en el celular y se los pasa, hasta tener la respuesta.
  // consultar(nombre, args) → resultado; apodos: ocultar/mostrar nombres de clientes.
  // → { texto, consultas, comprobado } o { error }
  async function conversar({ historial, pregunta, consultar, apodos }) {
    const { sinRespaldo } = root.CaseritoComun, { recorrer, sinMarcas } = root.CaseritoHerramientas;
    const hoy = new Date();
    const fecha = `${hoy.toLocaleDateString('es-PE', { weekday: 'long' })} ${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}, ${hoy.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}`;
    const mensajes = [...historial.slice(-6), { role: 'user', content: pregunta }].map(m => ({ role: m.role, content: apodos.ocultar(m.content).slice(0, 1500) }));
    const dicho = mensajes.filter(m => m.role === 'user').map(m => m.content);
    const datos = mensajes.filter(m => m.role === 'assistant').map(m => m.content);      // respuestas ya comprobadas
    // Una computadora sin tarjeta gráfica tarda mucho más que el servidor publicado
    const consultas = [], hasta = Date.now() + (/^http:/.test(config().url) ? 600000 : 60000);
    for (let vuelta = 0; vuelta < 5; vuelta++) {
      const r = await pedir({ mensajes, hoy: fecha, ultima: vuelta === 4 }, Math.max(1000, hasta - Date.now()));
      if (r.error) return r;
      if (!Array.isArray(r.llamadas) || !r.llamadas.length) {
        if (typeof r.texto !== 'string' || !r.texto.trim()) return { error: 'red' };
        return { texto: apodos.mostrar(r.texto), consultas, comprobado: !sinRespaldo(r.texto, datos, dicho).length };
      }
      const llamadas = r.llamadas.slice(0, 5);
      mensajes.push({ role: 'assistant', content: '', llamadas });
      for (const l of llamadas) {
        const { boton, ...res } = consultar(l.nombre, recorrer(l.args || {}, apodos.mostrar));
        const visible = apodos.paraIA(res);
        consultas.push({ nombre: l.nombre, r: { ...sinMarcas(res), boton } });
        mensajes.push({ role: 'tool', id: l.id, nombre: l.nombre, content: JSON.stringify(visible) });
        if (l.nombre !== 'calcular') datos.push(JSON.stringify(visible));
        else if (res.filas) {
          // Una cuenta vale como dato solo si sus números salieron de los datos o de lo que dijo el usuario
          const [exp, v] = res.filas[0], base = [...datos, ...dicho].join(' ');
          const ajenos = exp.match(/\d+(\.\d+)?/g).filter(n => !sinRespaldoNumero(n, base));
          if (!ajenos.length) datos.push(`S/ ${v}; ${v}; ${v}% ` + exp.match(/\d+(\.\d+)?/g).map(n => 'S/ ' + n).join(' '));
        }
      }
    }
    return { error: 'red' };
  }
  // 1, 7, 30 y 100 se aceptan siempre: son los "por día", "por semana" y "por ciento" de cualquier cuenta
  const sinRespaldoNumero = (n, base) => ['1', '7', '30', '100'].includes(n) || !root.CaseritoComun.sinRespaldo('S/ ' + n, [(base.match(/\d[\d.,]*\d|\d/g) || []).map(x => 'S/ ' + x).join(' ')]).length;

  // Búsqueda en internet: viaja SOLO la pregunta, sin historial ni datos del negocio.
  // → { texto, fuentes: [{ titulo, url }] } o { error }
  const buscar = (pregunta, apodos) => pedir({ internet: true, pregunta: apodos.ocultar(pregunta).slice(0, 300) }, 30000);

  root.CaseritoIA = { config, guardar, activa, conversar, buscar };
})(window);
