/** Gate interactive-only forms until hydration attaches their handlers. Codex, 2026-11-05. */
'use client'
import { useSyncExternalStore } from 'react'
const subscribe = () => () => {}
const clientSnapshot = () => true
const serverSnapshot = () => false
export function useClientReady() {
  return useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot)
}
