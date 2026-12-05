// Cuadre de Yape/Plin: compara las ventas anotadas con los avisos de pago que llegaron al celular.
// Cada pago sirve para una sola venta. Ante la duda no se empareja: es mejor que el bodeguero revise.
(function (root) {
  'use strict';
  const VENTANA = 30 * 60000;                       // el yapeo y la venta, a lo más 30 minutos de diferencia
  const BILLETERA = { yape: 'Yape', plin: 'Plin' };
  const centimos = n => Math.round(n * 100);
  const suma = l => l.reduce((a, x) => a + centimos(x), 0) / 100;

  // ventas: S.sales · pagos: [{ts, billetera, nombre, monto}]
  // vigiladoDesde: desde cuándo están activados los avisos (antes de eso no se puede comprobar nada)
  function cuadrar(ventas, pagos, { desde, hasta, vigiladoDesde = 0 }) {
    const delDia = x => x.ts >= desde && x.ts < hasta;
    const vs = ventas.filter(v => !v.voided && BILLETERA[v.method] && delDia(v)).sort((a, b) => a.ts - b.ts);
    const ps = pagos.filter(delDia).sort((a, b) => a.ts - b.ts);
    // todas las parejas posibles, primero las más cercanas en el tiempo
    const parejas = [];
    vs.forEach(v => ps.forEach(p => {
      const dif = Math.abs(v.ts - p.ts);
      if (p.billetera === BILLETERA[v.method] && centimos(p.monto) === centimos(v.total) && dif <= VENTANA) parejas.push({ v, p, dif });
    }));
    parejas.sort((a, b) => a.dif - b.dif);
    const usadas = new Set(), usados = new Set(), ok = [];
    for (const x of parejas) {
      if (usadas.has(x.v) || usados.has(x.p)) continue;
      usadas.add(x.v); usados.add(x.p); ok.push({ venta: x.v, pago: x.p });
    }
    ok.sort((a, b) => a.venta.ts - b.venta.ts);
    const sueltas = vs.filter(v => !usadas.has(v));
    const sinPago = sueltas.filter(v => v.ts >= vigiladoDesde);
    const sinComprobar = sueltas.filter(v => v.ts < vigiladoDesde);
    const sinVenta = ps.filter(p => !usados.has(p));
    return {
      ok, sinPago, sinVenta, sinComprobar,
      totales: { anotado: suma(vs.map(v => v.total)), llegado: suma(ps.map(p => p.monto)), confirmado: suma(ok.map(x => x.venta.total)) },
    };
  }

  const api = { cuadrar, VENTANA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CaseritoCuadre = api;
})(typeof window !== 'undefined' ? window : globalThis);
