// Modo claro / oscuro / automático. La preferencia es de ESTE celular (no viaja con los datos del negocio).
// Se carga en <head> para pintar el tema correcto desde el primer cuadro, sin parpadeo.
(function (root) {
  'use strict';
  const CLAVE = 'caserito_tema';                       // 'auto' | 'claro' | 'oscuro'
  const mq = root.matchMedia ? root.matchMedia('(prefers-color-scheme: dark)') : null;
  const COLOR_BARRA = { claro: '#05603a', oscuro: '#0e7a4b' };

  function preferencia() {
    try { const v = root.localStorage.getItem(CLAVE); return v === 'claro' || v === 'oscuro' ? v : 'auto'; } catch (e) { return 'auto'; }
  }
  const efectivo = p => (p === 'auto' ? (mq && mq.matches ? 'oscuro' : 'claro') : p);

  function aplicar() {
    const e = efectivo(preferencia());
    root.document.documentElement.dataset.tema = e;
    const meta = root.document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', COLOR_BARRA[e]);
    return e;
  }
  function guardar(p) {
    try { root.localStorage.setItem(CLAVE, p === 'claro' || p === 'oscuro' ? p : 'auto'); } catch (e) { /* sin espacio: igual se aplica ahora */ }
    return aplicar();
  }
  if (mq) (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(() => { if (preferencia() === 'auto') aplicar(); });
  aplicar();
  root.CaseritoTema = { preferencia, efectivo, guardar, aplicar };
})(window);
