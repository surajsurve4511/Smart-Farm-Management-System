import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

const baseURL = process.env.FARM_NGROK_URL?.replace(/\/$/, '')
const username = process.env.FARM_NGROK_USERNAME
const password = process.env.FARM_NGROK_PASSWORD

if (!baseURL || !username || !password) {
  throw new Error('Set FARM_NGROK_URL, FARM_NGROK_USERNAME, and FARM_NGROK_PASSWORD to run deployment UI checks.')
}

export default defineConfig({
  testDir: './tests/ui',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL,
    viewport: { width: 1440, height: 1000 },
    httpCredentials: { username, password },
    extraHTTPHeaders: { 'ngrok-skip-browser-warning': '1' },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined),
    },
  },
})
