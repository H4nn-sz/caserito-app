// La app como en Android: el plugin de SQLite se imita con el SQLite de Node, y la pantalla es la real.
import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';
const { pluginFalso } = createRequire(import.meta.url)('../datos/plugin-sqlite.js');

async function celular(page) {
  let plugin = pluginFalso();
  await page.exposeFunction('__sqlite', async (metodo, datos) => {
    try { return { ok: await plugin[metodo](datos) ?? null }; } catch (e) { return { error: e.message }; }
  });
  await page.addInitScript(() => {
    const llamar = metodo => async datos => {
      const r = await window.__sqlite(metodo, datos);
      if (r.error) throw new Error(r.error);
      return r.ok;
    };
    window.__copias = [];
    window.Capacitor = { isNativePlatform: () => true, Plugins: {
      CapacitorSQLite: Object.fromEntries(['createConnection', 'open', 'execute', 'query', 'executeSet'].map(m => [m, llamar(m)])),
      Copia: { guardar: async c => { window.__copias.push(c); return { guardado: true }; } },
    } };
  });
  return Object.assign(Object.create({ get db() { return plugin.db; } }), { danar() { plugin = pluginFalso(); } });
}
const contar = (plugin, tabla) => plugin.db.prepare(`SELECT COUNT(*) n FROM ${tabla}`).get().n;

test('en Android las ventas se guardan en SQLite y siguen ahí al volver a abrir', async ({ page }) => {
  const plugin = await celular(page);
  await page.goto('/');
  await page.locator('#bvDemo').click();
  const antes = contar(plugin, 'ventas');
  expect(antes).toBeGreaterThan(100);

  await page.locator('nav button', { hasText: 'Vender' }).click();
  await page.locator('[data-action="add"]').first().click();
  await page.locator('[data-action="checkout"]').first().click();
  await page.locator('#sheetBody [data-m="yape"]').first().click();
  await page.locator('#btnConfirm').click();
  await expect.poll(() => contar(plugin, 'ventas')).toBe(antes + 1);

  await page.reload();
  await expect(page.locator('.greet')).toBeVisible();        // ya cargó los datos
  await expect(page.locator('#bienvenida')).toHaveCount(0);
  await page.locator('[aria-label="Ajustes"]').click();
  await page.locator('#stExp').click();
  await expect.poll(() => page.evaluate(() => window.__copias.length)).toBe(1);
  const copia = JSON.parse(await page.evaluate(() => window.__copias[0].contenido));
  expect(copia.sales.length).toBe(antes + 1);
  expect(copia.sales.at(-1).method).toBe('yape');
});

test('si se borra localStorage, los datos de SQLite siguen y no sale la bienvenida', async ({ page }) => {
  const plugin = await celular(page);
  await page.goto('/');
  await page.locator('#bvDemo').click();
  const antes = contar(plugin, 'ventas');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('.greet')).toBeVisible();
  await expect(page.locator('#bienvenida')).toHaveCount(0);
  expect(contar(plugin, 'ventas')).toBe(antes);
});

test('si la base se daña, lo dice y solo usa la copia vieja si el vendedor acepta', async ({ page }) => {
  const plugin = await celular(page);
  await page.goto('/');
  await page.locator('#bvDemo').click();
  plugin.danar();
  await page.reload();
  await expect(page.locator('[role="alert"]')).toContainText('No encontramos los datos de tu bodega');
  await expect(page.locator('.greet')).toHaveCount(0);
  page.once('dialog', d => d.accept());
  await page.locator('#rcCopia').click();
  await expect(page.locator('.greet')).toBeVisible();
});
