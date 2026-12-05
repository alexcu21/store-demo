import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT || 3000);
const baseURL = process.env.BASE_URL || `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './tests',
  globalSetup: './tests/global-setup.ts',
  // Las pruebas comparten el stock de la tienda: corren una a la vez.
  fullyParallel: false,
  workers: 1,
  // Evidencia obligatoria: sin traza, captura y video de lo que falló, no se acepta el resultado.
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results/resultados.json' }],
  ],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Levanta la tienda si no está corriendo. Si ya la levantaste con `npm start`,
  // la reutiliza (así puedes activar bugs en vivo con `npm run bug:on`).
  webServer: {
    command: 'node server.js',
    url: baseURL,
    reuseExistingServer: true,
    env: { PORT: String(PORT), BUG: process.env.BUG || '' },
  },
});
