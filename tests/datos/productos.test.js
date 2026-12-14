const test = require('node:test');
const assert = require('node:assert/strict');
const { nuevaApi } = require('./ayuda.js');

test('listarProductos: todos, por categoría y solo stock bajo', async () => {
  const { datos } = nuevaApi();
  assert.equal((await datos.listarProductos()).length, 4);
  assert.deepEqual((await datos.listarProductos({ categoria: 'Bebidas' })).map(p => p.id), ['p1']);
  assert.deepEqual((await datos.listarProductos({ soloStockBajo: true })).map(p => p.id).sort(), ['p2', 'p4']);
});

test('listarProductos: devuelve copias (no se puede cambiar el estado desde fuera)', async () => {
  const { datos } = nuevaApi();
  (await datos.listarProductos())[0].stock = 999;
  assert.equal((await datos.listarProductos())[0].stock, 10);
});

test('guardarProducto: crea uno nuevo con id p… y lo guarda', async () => {
  const { datos, leer } = nuevaApi();
  const p = await datos.guardarProducto({ name: '  Atún en lata ', cat: 'Abarrotes', cost: 5.4, price: 6.5, stock: 6, min: 3 });
  assert.match(p.id, /^p/);
  assert.equal(p.name, 'Atún en lata');
  assert.equal(leer().products.length, 5);
});

test('guardarProducto: actualiza uno existente sin perder campos', async () => {
  const { datos } = nuevaApi();
  const p = await datos.guardarProducto({ id: 'p1', price: 2.8 });
  assert.equal(p.price, 2.8);
  assert.equal(p.name, 'Gaseosa 500 ml');
  assert.equal((await datos.listarProductos({ categoria: 'Bebidas' }))[0].price, 2.8);
});

test('guardarProducto: conserva los campos opcionales (sku, brand, size, img, barcode)', async () => {
  const { datos } = nuevaApi();
  const extra = { sku: 'ik-500', brand: 'Inca Kola', size: '500 ml', img: 'img/productos/inca-kola-500.jpg', barcode: '7750236173896' };
  const p = await datos.guardarProducto({ name: 'Inca Kola personal', cat: 'Gaseosas', cost: 2, price: 2.5, stock: 5, min: 2, ...extra });
  const guardado = (await datos.listarProductos()).find(x => x.id === p.id);
  for (const k of Object.keys(extra)) assert.equal(guardado[k], extra[k]);
});

test('guardarProducto: img acepta foto del celular (dataURL) y rechaza enlaces externos', async () => {
  const { datos } = nuevaApi();
  const foto = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  assert.equal((await datos.guardarProducto({ id: 'p1', img: foto })).img, foto);
  for (const img of ['https://ejemplo.com/x.jpg', 'http://x/y.png', '//x.com/y.png', 'javascript:alert(1)', 'data:text/html,<b>']) {
    await assert.rejects(() => datos.guardarProducto({ id: 'p1', img }), { codigo: 'DATO_INVALIDO' }, img);
  }
});

test('guardarProducto: opcional vacío lo quita; si no es texto da error', async () => {
  const { datos } = nuevaApi();
  await datos.guardarProducto({ id: 'p1', brand: 'Marca', img: 'img/x.jpg' });
  const p = await datos.guardarProducto({ id: 'p1', brand: '', img: null });
  assert.equal('brand' in p, false);
  assert.equal('img' in p, false);
  await assert.rejects(() => datos.guardarProducto({ id: 'p1', barcode: 7750 }), { codigo: 'DATO_INVALIDO' });
});

test('guardarProducto: redondea el dinero a céntimos', async () => {
  const { datos } = nuevaApi();
  assert.equal((await datos.guardarProducto({ id: 'p1', price: 2.499999 })).price, 2.5);
});

test('guardarProducto: valida los datos', async () => {
  const { datos } = nuevaApi();
  const base = { name: 'X', cost: 1, price: 2, stock: 1, min: 1 };
  await assert.rejects(() => datos.guardarProducto({ ...base, name: ' ' }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.guardarProducto({ ...base, price: -1 }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.guardarProducto({ ...base, cost: '1' }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.guardarProducto({ ...base, stock: 1.5 }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.guardarProducto({ ...base, min: -1 }), { codigo: 'DATO_INVALIDO' });
  await assert.rejects(() => datos.guardarProducto({ ...base, id: 'p999' }), { codigo: 'NO_EXISTE' });
});

test('stockBajo: stock ≤ mínimo, el más urgente primero', async () => {
  const { datos } = nuevaApi();
  // p4: 0/0 → 0, p2: 3/5 → 0.6
  assert.deepEqual((await datos.stockBajo()).map(p => p.id), ['p4', 'p2']);
});
