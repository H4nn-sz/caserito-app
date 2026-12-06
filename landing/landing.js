const $ = s => document.querySelector(s);

// Aparición suave al bajar
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const ojo = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visto'); ojo.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => ojo.observe(el));

  // Barra fija en celular: se oculta mientras se ve la portada o el cierre
  const barra = $('.barra');
  if (barra) {
    const vistos = new Set();
    const mira = new IntersectionObserver(es => {
      es.forEach(e => e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target));
      barra.classList.toggle('oculta', vistos.size > 0);
    });
    document.querySelectorAll('.hero, .cierre').forEach(el => mira.observe(el));
  }
}

// En celular, deja a la vista la pestaña de la página actual
const actual = $('.nav nav [aria-current]');
if (actual) actual.parentElement.scrollLeft = actual.offsetLeft - actual.parentElement.offsetLeft - 16;

// Calculadora de ganancia
if ($('#costo')) {
  const soles = n => 'S/ ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const calcular = () => {
    const c = +$('#costo').value, p = +$('#precio').value, n = +$('#cant').value;
    const total = (p - c) * n * 30;
    $('#o-costo').textContent = soles(c);
    $('#o-precio').textContent = soles(p);
    $('#o-cant').textContent = n + (n === 1 ? ' unidad' : ' unidades');
    $('#titulo-total').textContent = total < 0 ? 'En 30 días perderías' : 'En 30 días ganarías';
    $('#total').textContent = soles(Math.abs(total));
    $('#total').classList.toggle('perdida', total < 0);
    $('#consejo').textContent = total < 0 ? 'Ojo: estás vendiendo bajo el costo.' : total === 0 ? 'Así no ganas nada. Revisa el precio.' : `Ganas ${soles(p - c)} por cada unidad.`;
  };
  ['costo', 'precio', 'cant'].forEach(id => $('#' + id).addEventListener('input', calcular));
  calcular();
}
