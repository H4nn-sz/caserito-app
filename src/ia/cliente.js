// Conexión del asistente con la IA (server/). Apagada de fábrica: se activa en Ajustes con la dirección del servidor
// y un código de prueba. Solo se envía la pregunta escrita; nunca las ventas, el inventario ni los fiados.
// Aquí no hay claves de ninguna IA: esas viven en el servidor.
(function (root) {
  'use strict';

  const LLAVE = 'caserito_ia';          // preferencia de este celular, fuera de la copia de seguridad

  function config() {
    try {
      const c = JSON.parse(root.localStorage.getItem(LLAVE)) || {};
      return { url: String(c.url || ''), codigo: String(c.codigo || '') };
    } catch (e) { return { url: '', codigo: '' }; }
  }

  // Solo https; http se permite únicamente para probar en la misma computadora
  const urlValida = u => /^https:\/\/[^\s]+$/i.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[^\s]*)?$/i.test(u);

  function guardar(url, codigo) {
    const u = String(url || '').trim().replace(/\/+$/, '');
    if (u && !urlValida(u)) return false;
    root.localStorage.setItem(LLAVE, JSON.stringify({ url: u, codigo: String(codigo || '').trim() }));
    return true;
  }

  const activa = () => urlValida(config().url);

  // → { orden } (una de CaseritoOrdenes) o { error: 'cupo' | 'codigo' | 'red' }
  async function preguntar(pregunta, espera = 30000) {
    const c = config();
    const corte = new AbortController();
    const reloj = setTimeout(() => corte.abort(), espera);
    try {
      const r = await fetch(c.url + '/entender', {
        method: 'POST', signal: corte.signal,
        headers: { 'content-type': 'application/json', 'x-caserito-codigo': c.codigo },
        body: JSON.stringify({ pregunta: String(pregunta).slice(0, 300) }),
      });
      if (r.status === 429) return { error: 'cupo' };
      if (r.status === 401) return { error: 'codigo' };
      if (!r.ok) return { error: 'red' };
      const orden = root.CaseritoOrdenes.validar(await r.text());
      return orden ? { orden } : { error: 'red' };
    } catch (e) { return { error: 'red' }; } finally { clearTimeout(reloj); }
  }

  root.CaseritoIA = { config, guardar, activa, preguntar };
})(window);
