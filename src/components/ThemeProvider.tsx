'use client'

/** Persisted theme without hiding server-rendered pages. Codex, 2026-10-26. */
import { createContext, useContext, useEffect, useSyncExternalStore } from 'react'

type Theme = 'light' | 'dark'
interface ThemeContextType { theme: Theme; toggleTheme: () => void; setTheme: (theme: Theme) => void }
const ThemeContext = createContext<ThemeContextType>({ theme: 'light', toggleTheme: () => {}, setTheme: () => {} })
const themeEvent = 'farm-theme-change'

function readTheme(): Theme {
  try { return localStorage.getItem('farm-os-theme') === 'dark' ? 'dark' : 'light' }
  catch { return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light' }
}
function subscribe(listener: () => void) {
  window.addEventListener(themeEvent, listener)
  window.addEventListener('storage', listener)
  return () => { window.removeEventListener(themeEvent, listener); window.removeEventListener('storage', listener) }
}
function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme)
  document.documentElement.classList.toggle('dark', theme === 'dark')
}
function setTheme(theme: Theme) {
  try { localStorage.setItem('farm-os-theme', theme) } catch { /* Theme still applies when storage is unavailable. */ }
  applyTheme(theme)
  window.dispatchEvent(new Event(themeEvent))
}
export function useTheme() { return useContext(ThemeContext) }
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore<Theme>(subscribe, readTheme, () => 'light')
  useEffect(() => { applyTheme(theme) }, [theme])
  return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme: () => setTheme(theme === 'light' ? 'dark' : 'light') }}>{children}</ThemeContext.Provider>
}
