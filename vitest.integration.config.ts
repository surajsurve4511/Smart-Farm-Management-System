/** Database integration suite, invoked only by the isolated local database runner. */
import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'
export default defineConfig({
  resolve: { alias: {
    '@': fileURLToPath(new URL('./src', import.meta.url)),
    'server-only': fileURLToPath(new URL('./tests/mocks/server-only.ts', import.meta.url)),
  } },
  test: { include: ['tests/security-db/**/*.test.ts'], environment: 'node', maxWorkers: 1 },
})
