'use client'

/** Workspace frame and searchable module directory. Codex, 2026-10-25. */
import { useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { ArrowUpRight, Menu, Moon, Plus, Search, Sun, X } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { useTheme } from './ThemeProvider'
import {
  getFilteredWorkspaceLinks,
  type OperationalPersona,
} from '@/lib/navigation'

interface DashboardShellProps {
  userEmail: string
  children: React.ReactNode
  persona?: OperationalPersona
  enabledModules?: string[]
}

export function DashboardShell({
  userEmail,
  children,
  persona = 'broadacre_crops',
  enabledModules,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const { theme, toggleTheme } = useTheme()
  const pathname = usePathname()
  const activeLinks = getFilteredWorkspaceLinks(persona, enabledModules)
  const current = activeLinks.find(link => link.href === pathname)?.label || 'Overview'
  const results = activeLinks.filter(link => link.label.toLowerCase().includes(search.trim().toLowerCase()))
  return <div className="workspace">
    <a href="#workspace-content" className="skip-link">Skip to content</a>
    <Sidebar
      userEmail={userEmail}
      mobileOpen={mobileOpen}
      onMobileClose={() => setMobileOpen(false)}
      persona={persona}
      enabledModules={enabledModules}
    />
    <div className="workspace-body">
      <header className="workspace-topbar">
        <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={22} /></button>
        <div className="breadcrumb"><span>Workspace</span><span>/</span><strong>{current}</strong></div>
        <div className="workspace-search" onKeyDown={event => { if (event.key === 'Escape') setSearch('') }}>
          <Search size={17} />
          <input aria-label="Find a farm tool" placeholder="Find a tool…" value={search} onChange={event => setSearch(event.target.value)} aria-controls={search.trim() ? 'tool-results' : undefined} />
          {search && <button onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}
          {search.trim() && <div id="tool-results" className="tool-results" aria-label="Matching tools">
            {results.length ? results.map(({ href, label, icon: Icon }) => <Link href={href} key={href} onClick={() => setSearch('')}><Icon size={17} /><span>{label}</span><ArrowUpRight size={15} /></Link>) : <p>No matching tools. Try “farm” or “market”.</p>}
          </div>}
        </div>
        <button className="icon-button theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}</button>
        <Link href="/dashboard/daily-log" className="topbar-add"><Plus size={17} /><span>New entry</span></Link>
        <Link href="/dashboard/settings" className="topbar-avatar" aria-label="Your profile">{userEmail.charAt(0).toUpperCase()}</Link>
      </header>
      <main id="workspace-content" tabIndex={-1} className="workspace-content legacy-module">{children}</main>
      <footer className="workspace-footer"><span>Made for the way you grow.</span><span>Farm OS <span aria-hidden="true">✳</span></span></footer>
    </div>
  </div>
}
