/** Map Next.js's server-only marker to a test-only no-op for direct Node integration tests. Codex, 2026-11-14. */
const markerUrl = new URL('./server-only.mjs', import.meta.url).href

export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'server-only') return { url: markerUrl, shortCircuit: true }
  return nextResolve(specifier, context)
}
