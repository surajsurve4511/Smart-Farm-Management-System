/** Local browser checks for the Farm OS redesign. Codex, 2026-10-26. */
import { defineConfig } from '@playwright/test'

const port = Number(process.env.FARM_TEST_PORT || 3101)
if (!process.env.FARM_E2E_DATABASE?.startsWith('farm_browser_test_')) throw new Error('Use npm run test:ui to provision an isolated database')

export default defineConfig({
  testDir: './tests/ui',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    viewport: { width: 1440, height: 1000 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined },
  },
  webServer: {
    command: `npm run dev -- --webpack --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
