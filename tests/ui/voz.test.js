// Pruebas del intérprete de venta por voz (src/ui/voz.js) con la bodega de demostración.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const V = require('../../src/ui/voz.js');

const ctx = { window: {} };
for (const f of ['catalogo.js', 'data.js']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'), ctx);
const demo = ctx.window.CASERITO_DEMO();
const P = demo.products;
const populares = {};
demo.sales.forEach(s => s.items.forEach(i => { populares[i.pid] = (populares[i.pid] || 0) + i.qty; }));
const nombre = id => { const p = P.find(x => x.id === id); return `${p.name}${p.size ? ' ' + p.size : ''}`; };
const leer = t => {
  const r = V.interpretar(t, P, { populares });
  return { ...r, lista: r.items.map(i => `${i.qty} × ${nombre(i.pid)}`) };
};

test('cantidad, marca y tamaño dicho con palabras', () => {
  assert.deepEqual(leer('dos Inca Kola de litro').lista, ['2 × Inca Kola 1 L']);
  assert.deepEqual(leer('una coca de litro y medio').lista, ['1 × Coca-Cola 1.5 L']);
  assert.deepEqual(leer('dame una Coca-Cola de 3 litros por favor').lista, ['1 × Coca-Cola 3 L']);
  assert.deepEqual(leer('inca 3').lista, ['1 × Inca Kola 3 L']);
  assert.deepEqual(leer('tres Pepsi 450').lista, ['3 × Pepsi 450 ml']);
});

test('varios productos en una frase, con o sin "y"', () => {
  assert.deepEqual(leer('una inca kola de 600 una coca de 600').lista, ['1 × Inca Kola 600 ml', '1 × Coca-Cola 600 ml']);
  assert.deepEqual(leer('dos chelas y una agüita').lista, ['2 × Cerveza 630 ml', '1 × Agua mineral 625 ml']);
});

test('"un sol de pan" calcula cuántos panes son', () => {
  assert.deepEqual(leer('un sol de pan').lista, ['5 × Pan francés (unidad)']);
});

test('docena y media docena', () => {
  assert.deepEqual(leer('media docena de huevos').lista, ['6 × Huevo (unidad)']);
});

test('sin azúcar solo cuando lo piden', () => {
  assert.deepEqual(leer('una inca kola sin azúcar de 500').lista, ['1 × Inca Kola Sin azúcar 500 ml']);
  assert.deepEqual(leer('una inca kola de 500').lista, ['1 × Inca Kola 500 ml']);
});

test('7 Up no se confunde con 7 unidades', () => {
  const r = leer('una 7 Up de 3 litros');
  assert.deepEqual(r.lista, ['1 × 7Up 3 L']);
});

test('método de pago y cliente del fiado', () => {
  assert.equal(leer('dos cervezas plin').metodo, 'plin');
  assert.equal(leer('una coca de litro, Yape').metodo, 'yape');
  assert.equal(leer('2 Inca Kola de litro y un Sol de pan, YAP').metodo, 'yape');
  assert.equal(leer('tres Pepsi 450 en efectivo').metodo, 'efectivo');
  const f = leer('un kilo de arroz, fiado a la señora Carmen');
  assert.equal(f.metodo, 'fiado');
  assert.equal(f.cliente, 'Sra. Carmen');
  assert.deepEqual(f.lista, ['1 × Arroz extra 1 kg']);
  assert.equal(leer('una big cola de 3 litros fiado para don Lucho').cliente, 'Don Lucho');
});

test('sin tamaño elige el que más se vende y lo marca como dudoso', () => {
  const r = V.interpretar('una inca kola', P, { populares });
  assert.equal(r.items.length, 1);
  assert.equal(r.items[0].dudoso, true);
  assert.ok(r.items[0].alternativas.length >= 2);
  assert.ok(r.items[0].alternativas.every(id => /Inca Kola/.test(nombre(id))));
});

test('lo que no conoce lo devuelve aparte, sin inventar', () => {
  const r = leer('dos chelas y un chupetín');
  assert.deepEqual(r.lista, ['2 × Cerveza 630 ml']);
  assert.deepEqual(r.noEntendi, ['un chupetin']);
  assert.deepEqual(leer('').items, []);
});

test('lo que el reconocedor escribe mal: "única cola" es Inca Kola, no Coca-Cola', () => {
  assert.deepEqual(leer('única cola de litro').lista, ['1 × Inca Kola 1 L']);
  assert.deepEqual(leer('Una Inca cola de Litro.').lista, ['1 × Inca Kola 1 L']);
  assert.deepEqual(leer('Una esprité de medio litro').lista, ['1 × Sprite 500 ml']);
});

test('textos reales que devolvió Whisper small con la lista de productos', () => {
  const a = leer('Dos Inca Kola de litro y un sol de pan, Yape.');
  assert.deepEqual(a.lista, ['2 × Inca Kola 1 L', '5 × Pan francés (unidad)']);
  assert.equal(a.metodo, 'yape');
  const b = leer('Tres Pinsen y una Coca-Cola de tres litros, fiado a la señora Carmen.');
  // la demo no tiene Pilsen (solo "Cerveza 630 ml"): no se adivina, se avisa aparte
  assert.deepEqual(b.lista, ['1 × Coca-Cola 3 L']);
  assert.deepEqual(b.noEntendi, ['tres pinsen']);
  assert.equal(b.cliente, 'Sra. Carmen');
  assert.deepEqual(leer('Una Sprite de medio litro y media docena de huevos, Plin.').lista, ['1 × Sprite 500 ml', '6 × Huevo (unidad)']);
  assert.deepEqual(leer('1 Kg de arroz y una Big Cola de 3 litros.').lista, ['1 × Arroz extra 1 kg', '1 × Big Cola 3.03 L']);
});

test('mejorDe elige la versión del reconocedor que mejor se entiende', () => {
  const r = V.mejorDe(['dos inca cola de litro', 'dos Inca Kola de litro'], P, { populares });
  assert.deepEqual(r.items.map(i => [i.qty, nombre(i.pid)]), [[2, 'Inca Kola 1 L']]);
});

test('con gas y sin gas no se confunden, y lo que el producto no tiene queda en duda', () => {
  const lista = [['sg', 'Agua San Mateo sin gas', 'San Mateo', '600 ml', 'agua-san-mateo-sin-gas-600-ml'], ['cg', 'Agua San Mateo con gas', 'San Mateo', '600 ml', 'agua-san-mateo-con-gas-600-ml'],
    ['mi', 'Agua mineral 625 ml', '', '', ''], ['bi', 'Agua Cielo sin gas', 'Cielo', '7 L', 'agua-cielo-sin-gas-bidon-7-l']].map(([id, name, brand, size, sku]) => ({ id, name, brand, size, sku, price: 2 }));
  const pid = q => V.interpretar(q, lista).items[0];
  assert.strictEqual(pid('dos aguas san mateo con gas').pid, 'cg');
  assert.strictEqual(pid('dos aguas san mateo sin gas').pid, 'sg');
  assert.strictEqual(pid('un bidon de agua').pid, 'bi');
  assert.strictEqual(V.interpretar('un agua san luis', [lista[2]]).items[0].dudoso, true);
});
