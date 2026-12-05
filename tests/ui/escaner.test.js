// Pruebas del buscador por código de barras (src/ui/escaner.js) con el catálogo real de gaseosas.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const E = require('../../src/ui/escaner.js');

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../catalogo.js'), 'utf8'), ctx);
const CAT = ctx.window.CASERITO_CATALOGO;

test('normaliza: solo dígitos y UPC-A igual a EAN-13 con 0 adelante', () => {
  assert.equal(E.normalizar(' 7751271 001234 '), '7751271001234');
  assert.equal(E.normalizar('049000050103'), '0049000050103');
  assert.equal(E.normalizar('12345678'), '12345678');       // EAN-8 se queda igual
  assert.equal(E.normalizar(''), '');
});

test('encuentra cada gaseosa del catálogo por su código', () => {
  const conCodigo = CAT.filter(c => c.barcode);
  assert.ok(conCodigo.length > 100, 'el catálogo trae códigos reales');
  for (const c of conCodigo) {
    const r = E.buscar(c.barcode, CAT);
    assert.ok(r, `no encontró ${c.sku}`);
    assert.equal(E.normalizar(r.barcode), E.normalizar(c.barcode));
  }
});

test('un código desconocido no devuelve nada (no se inventa el producto)', () => {
  assert.equal(E.buscar('0000000000000', CAT), null);
  assert.equal(E.buscar('abc', CAT), null);
});
