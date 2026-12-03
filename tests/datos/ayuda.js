// Utilidades compartidas por las pruebas de la capa de datos.
const { crearDatos } = require('../../src/data/datos.js');

/** Imitación mínima de localStorage. */
function almacenFalso(inicial = {}) {
  const m = new Map(Object.entries(inicial));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
    claves: () => [...m.keys()],
  };
}

/** Bodega pequeña y predecible (versión 2). */
function estadoBase() {
  return {
    version: 2,
    shopName: 'Bodega de prueba',
    mode: 'simple',
    products: [
      { id: 'p1', emoji: '🥤', name: 'Gaseosa 500 ml', cat: 'Bebidas', cost: 1.8, price: 2.5, stock: 10, min: 5 },
      { id: 'p2', emoji: '🍚', name: 'Arroz 1 kg', cat: 'Abarrotes', cost: 4.2, price: 5, stock: 3, min: 5 },
      { id: 'p3', emoji: '🥖', name: 'Pan francés', cat: 'Panadería', cost: 0.15, price: 0.2, stock: 100, min: 40 },
      { id: 'p4', emoji: '🧺', name: 'Detergente', cat: 'Limpieza', cost: 1.5, price: 2, stock: 0, min: 0 },
    ],
    sales: [],
    moves: [],
    expenses: [],
  };
}

/** Crea la API con un reloj controlable. */
function nuevaApi({ estado = estadoBase(), reloj = 1000 } = {}) {
  const storage = almacenFalso();
  const tiempo = { ahora: reloj };
  const datos = crearDatos({ storage, semilla: () => estado, ahora: () => tiempo.ahora });
  const leer = () => JSON.parse(storage.getItem('caserito_v1'));
  return { datos, storage, tiempo, leer };
}

module.exports = { almacenFalso, estadoBase, nuevaApi };
