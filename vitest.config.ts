/** Isolated server security regression tests. Codex, 2026-10-26. */
import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'
export default defineConfig({
  resolve: { alias: {
    '@': fileURLToPath(new URL('./src', import.meta.url)),
    'server-only': fileURLToPath(new URL('./tests/mocks/server-only.ts', import.meta.url)),
  } },
  test: { include: ['tests/security/**/*.test.ts', 'tests/unit/**/*.test.ts'], environment: 'node', clearMocks: true },
})
