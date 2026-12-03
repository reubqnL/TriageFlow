import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: process.env.E2E_CHROMIUM_PATH,
      args: process.env.E2E_CHROMIUM_PATH
        ? ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote']
        : [],
    },
  },
  webServer: {
    command: 'npm start',
    url: 'http://127.0.0.1:4173/api/health',
    reuseExistingServer: false,
    env: { PORT: '4173', DATABASE_PATH: './data/e2e.sqlite', OPENAI_API_KEY: '' },
  },
});
