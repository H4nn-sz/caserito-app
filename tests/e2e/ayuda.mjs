// Ayudas comunes: abre la app limpia (datos de demostración) y falla si hay errores en la consola.
import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, usar) => {
    const errores = [];
    page.on('pageerror', e => errores.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !m.location().url.includes(':8787')) errores.push(m.text()); });      // 8787: servidor de IA de mentira, que a propósito falla
    await page.goto('/');
    await page.locator('#bvDemo').click();      // primer arranque: se prueba con datos de ejemplo
    await expect(page.locator('nav')).toBeVisible();
    await usar(page);
    expect(errores, 'errores en la consola').toEqual([]);
  },
});
export { expect };

// Estado guardado de la app
export const estado = page => page.evaluate(() => JSON.parse(localStorage.getItem('caserito_v1')));
export const producto = async (page, id) => (await estado(page)).products.find(p => p.id === id);

// Un producto con stock de sobra, para vender sin tropezar con el límite
export async function productoConStock(page, min = 5) {
  const s = await estado(page);
  return s.products.find(p => p.stock >= min && p.price > 1 && p.price < 15);
}

export async function irA(page, nombre) {
  await page.locator('nav button', { hasText: nombre }).click();
}
