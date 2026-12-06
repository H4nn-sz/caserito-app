// Pruebas de punta a punta en tamaño celular (375×812). Ver tests/README.md
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:5175',
    ...devices['Pixel 7'],
    viewport: { width: 375, height: 812 },
    locale: 'es-PE',
    timezoneId: 'America/Lima',
    trace: 'retain-on-failure',
  },
  webServer: { command: 'node tools/servidor.mjs 5175', url: 'http://localhost:5175', reuseExistingServer: !process.env.CI },
});
