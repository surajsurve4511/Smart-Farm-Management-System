/** Real-schema feature regression configuration. Codex, 2026-10-27. */
import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'
export default defineConfig({
  resolve: { alias: {
    '@': fileURLToPath(new URL('./src', import.meta.url)),
    'server-only': fileURLToPath(new URL('./tests/mocks/server-only.ts', import.meta.url)),
  } },
  test: { include: process.env.FARM_ACCEPTANCE === '1' ? ['tests/contracts/**/*.test.ts'] : ['tests/features-db/**/*.test.ts'], environment: 'node', maxWorkers: 1, fileParallelism: false },
})
