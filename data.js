/* Datos de demostración: una bodega típica de barrio en Lima.
   Se generan 60 días de ventas simuladas para que el dashboard tenga contenido. */
(function () {
  const PRODUCTS = [
    // [emoji, nombre, categoría, costo, precio, stock, mínimo, popularidad]
    ['💧', 'Agua mineral 625 ml', 'Bebidas', 0.90, 1.50, 40, 15, 8],
    ['🍺', 'Cerveza 630 ml', 'Bebidas', 5.20, 7.00, 22, 12, 6],
    ['🧃', 'Bebida rehidratante', 'Bebidas', 2.20, 3.00, 5, 6, 3],
    ['🍚', 'Arroz extra 1 kg', 'Abarrotes', 4.20, 5.00, 18, 10, 7],
    ['🍬', 'Azúcar rubia 1 kg', 'Abarrotes', 3.60, 4.20, 14, 8, 5],
    ['🫒', 'Aceite vegetal 1 L', 'Abarrotes', 8.90, 10.50, 7, 6, 4],
    ['🍝', 'Fideos spaghetti 500 g', 'Abarrotes', 2.60, 3.30, 20, 8, 5],
    ['🐟', 'Atún en lata', 'Abarrotes', 5.40, 6.50, 3, 6, 3],
    ['🥛', 'Leche evaporada tarro', 'Abarrotes', 3.80, 4.50, 26, 12, 8],
    ['🥚', 'Huevo (unidad)', 'Abarrotes', 0.45, 0.60, 90, 30, 9],
    ['🥖', 'Pan francés (unidad)', 'Panadería', 0.15, 0.20, 120, 40, 10],
    ['🍞', 'Pan de molde', 'Panadería', 6.20, 7.50, 4, 3, 2],
    ['🍪', 'Galletas de soda', 'Snacks', 0.50, 0.80, 48, 20, 7],
    ['🍫', 'Chocolate con maní', 'Snacks', 1.20, 1.80, 30, 12, 6],
    ['🥔', 'Papitas fritas bolsa', 'Snacks', 1.00, 1.50, 16, 10, 4],
    ['🍭', 'Caramelos (unidad)', 'Snacks', 0.10, 0.20, 200, 50, 6],
    ['🧼', 'Jabón de lavar', 'Limpieza', 2.20, 3.00, 12, 6, 3],
    ['🧺', 'Detergente 150 g', 'Limpieza', 1.50, 2.00, 2, 8, 4],
    ['🧻', 'Papel higiénico x2', 'Limpieza', 1.80, 2.50, 18, 8, 4],
    ['🫧', 'Lejía 1 L', 'Limpieza', 2.80, 3.50, 9, 5, 2],
    ['🧴', 'Shampoo sachet', 'Cuidado', 0.40, 0.70, 60, 20, 3],
    ['🪥', 'Pasta dental 75 ml', 'Cuidado', 3.00, 4.00, 8, 4, 1],
    ['🔥', 'Gas balón 10 kg', 'Otros', 36.00, 42.00, 3, 2, 1],
    ['🕯️', 'Velas (paquete)', 'Otros', 1.20, 2.00, 10, 4, 1],
  ];

  // Gaseosas que la bodega de demo tiene a la venta: [sku del catálogo, stock, mínimo, popularidad]
  // Solo presentaciones que existen en tiendas del Perú (ver docs/catalogo/README.md).
  const SODAS = [
    ['ik-500', 34, 12, 9], ['ik-600', 18, 8, 5], ['ik-1l', 10, 6, 4], ['ik-15l', 9, 6, 5], ['ik-3l', 4, 4, 3],
    ['iksa-500', 8, 6, 2], ['cc-500', 28, 12, 7], ['cc-600', 14, 8, 4], ['cc-1l', 7, 6, 3], ['cc-15l', 6, 6, 4],
    ['cc-3l', 3, 4, 3], ['ccsa-500', 10, 6, 2], ['sp-500', 15, 8, 3], ['sp-3l', 4, 3, 1],
    ['fanta-naranja-500-ml', 10, 6, 2], ['fk-500', 8, 6, 2], ['pepsi-450-ml', 12, 8, 2], ['pp-3l', 3, 3, 1],
    ['7up-450-ml', 10, 6, 2], ['7up-3l', 2, 3, 1], ['gb-450', 12, 6, 2], ['concordia-pina-450-ml', 8, 6, 1],
    ['kola-real-pina-400-ml', 15, 8, 2], ['big-400', 20, 10, 3], ['big-cola-3-03-l', 4, 3, 1],
    ['oro-3-03-l', 3, 3, 1], ['hey-fit-golden-fizz-600-ml', 6, 4, 1],
  ];

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildDemo() {
    const r = rng(20261204);
    const cat = (window.CASERITO_CATALOGO || []);
    const products = SODAS.map(([sku, stock, min, pop], i) => {
      const c = cat.find(x => x.sku === sku);
      return c && { id: 'pg' + (i + 1), sku, name: c.name, size: c.size, brand: c.brand, img: c.img, barcode: c.barcode,
        cat: 'Gaseosas', cost: c.cost, price: c.price, stock, min, pop };
    }).filter(Boolean).concat(PRODUCTS.map((p, i) => ({
      id: 'p' + (i + 1), emoji: p[0], name: p[1], cat: p[2], cost: p[3], price: p[4], stock: p[5], min: p[6], pop: p[7],
    })));
    const totalPop = products.reduce((s, p) => s + p.pop, 0);
    function pick() {
      let x = r() * totalPop;
      for (const p of products) { x -= p.pop; if (x <= 0) return p; }
      return products[0];
    }
    const hourW = [0,0,0,0,0,0,2,6,7,5,3,3,4,3,2,2,3,4,6,8,7,4,2,0];
    const hourTot = hourW.reduce((a, b) => a + b, 0);
    function pickHour() {
      let x = r() * hourTot;
      for (let h = 0; h < 24; h++) { x -= hourW[h]; if (x <= 0) return h; }
      return 19;
    }
    const names = ['Sra. Carmen', 'Don Lucho', 'Vecina Maritza', 'Joven Kevin', 'Sr. Ramírez'];
    const sales = [], moves = [], expenses = [];
    const now = new Date();
    let id = 1;
    for (let d = 59; d >= 0; d--) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d);
      const dow = day.getDay();
      let n = 45 + Math.floor(r() * 20) + (dow === 0 || dow === 6 ? 15 : 0);
      if (d === 0) n = Math.round(n * Math.min(1, now.getHours() / 21));
      for (let i = 0; i < n; i++) {
        const h = pickHour();
        if (d === 0 && h > now.getHours()) continue;
        const ts = new Date(day); ts.setHours(h, Math.floor(r() * 60));
        const k = 1 + Math.floor(r() * r() * 4);
        const items = [];
        for (let j = 0; j < k; j++) {
          const p = pick();
          const q = p.price < 1 ? 1 + Math.floor(r() * 6) : 1 + Math.floor(r() * r() * 2);
          const ex = items.find(it => it.pid === p.id);
          if (ex) ex.qty += q; else items.push({ pid: p.id, qty: q, price: p.price, cost: p.cost });
        }
        const total = Math.round(items.reduce((s, it) => s + it.qty * it.price, 0) * 100) / 100;
        const m = r();
        const method = m < 0.52 ? 'efectivo' : m < 0.82 ? 'yape' : m < 0.92 ? 'plin' : 'fiado';
        const sale = { id: 's' + id++, ts: ts.getTime(), items, total, method };
        if (method === 'fiado') { sale.customer = names[Math.floor(r() * names.length)]; sale.paid = d > 6 || r() < 0.3; }
        sales.push(sale);
      }
      // Reposición cada ~3 días
      if (d % 2 === 0 && !(d === 0 && now.getHours() < 9)) {
        const ts = new Date(day); ts.setHours(8, 30);
        products.forEach(p => {
          if (r() < 0.5) moves.push({ id: 'm' + id++, ts: ts.getTime(), pid: p.id, type: 'in', qty: Math.max(p.min, Math.round(p.min * (1.5 + r() * 2))), note: 'Compra a distribuidor' });
        });
      }
      if (r() < 0.12 && d > 0) {
        const p = pick(); const ts = new Date(day); ts.setHours(21, 10);
        moves.push({ id: 'm' + id++, ts: ts.getTime(), pid: p.id, type: 'out', qty: 1 + Math.floor(r() * 2), note: r() < 0.5 ? 'Merma / vencido' : 'Consumo propio' });
      }
    }
    // Gastos fijos de los meses cubiertos
    for (let mOff = 2; mOff >= 0; mOff--) {
      const base = new Date(now.getFullYear(), now.getMonth() - mOff, 1);
      const add = (day, concept, amount) => {
        const ts = new Date(base.getFullYear(), base.getMonth(), day, 10);
        if (ts <= now) expenses.push({ id: 'g' + id++, ts: ts.getTime(), concept, amount });
      };
      add(1, 'Alquiler del local', 800);
      add(5, 'Luz', 135);
      add(5, 'Agua', 45);
      add(12, 'Bolsas y útiles', 38);
      add(20, 'Internet / recarga', 60);
    }
    return {
      version: 1, demo: 3,
      shopName: 'Bodega Doña Rosa',
      ownerName: 'Rosa',
      mode: 'simple',
      products: products.map(({ pop, ...p }) => p),
      sales, moves, expenses,
    };
  }

  window.CASERITO_DEMO = buildDemo;
})();
