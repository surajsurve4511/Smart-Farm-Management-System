'use client'

/** Responsive workspace navigation with a native modal drawer. Codex, 2026-10-25. */
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { ArrowUpRight, LogOut, Settings, Sparkles, X } from 'lucide-react'
import { Brand } from './Brand'
import {
  getFilteredNavigation,
  PERSONA_DEFINITIONS,
  type OperationalPersona,
} from '@/lib/navigation'

interface SidebarProps {
  userEmail: string
  mobileOpen?: boolean
  onMobileClose: () => void
  persona?: OperationalPersona
  enabledModules?: string[]
}

export function Sidebar({
  userEmail,
  mobileOpen = false,
  onMobileClose,
  persona = 'broadacre_crops',
  enabledModules,
}: SidebarProps) {
  const pathname = usePathname()
  const drawer = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (mobileOpen) drawer.current?.showModal()
    else drawer.current?.close()
    if (!mobileOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [mobileOpen])

  const activeNav = getFilteredNavigation(persona, enabledModules)
  const personaMeta = PERSONA_DEFINITIONS[persona] || PERSONA_DEFINITIONS.broadacre_crops

  const content = <>
    <div className="sidebar-brand"><Brand href="/dashboard" inverse />
      <button className="icon-button drawer-close" onClick={onMobileClose} aria-label="Close navigation"><X size={20} /></button>
    </div>
    <div className="workspace-label">
      <span className="workspace-avatar" aria-hidden="true">✳</span>
      <div>
        <strong>{personaMeta.title}</strong>
        <small>{personaMeta.scale}</small>
      </div>
    </div>
    <nav className="sidebar-nav" aria-label="Main navigation">
      {activeNav.map(group => <div className="nav-group" key={group.label}>
        <p className="nav-label">{group.label}</p>
        {group.items.map(({ href, label, icon: Icon }) => {
          const active = href === '/dashboard' ? pathname === href : pathname.startsWith(href)
          return <Link key={href} href={href} onClick={onMobileClose} className={`nav-link ${active ? 'is-active' : ''}`} aria-current={active ? 'page' : undefined}>
            <Icon size={18} /><span>{label}</span>{label === 'Farm assistant' && <span className="nav-ai">AI</span>}
          </Link>
        })}
      </div>)}
    </nav>
    <Link href="/dashboard/ai-chat" onClick={onMobileClose} className="sidebar-tip"><Sparkles size={20} /><div><strong>A second opinion, anytime.</strong><small>Ask your farm assistant <ArrowUpRight size={13} /></small></div></Link>
    <div className="sidebar-footer">
      <Link href="/dashboard/settings" className="nav-link" onClick={onMobileClose}><Settings size={18} />Settings</Link>
      <div className="sidebar-account"><span className="account-avatar">{userEmail.charAt(0).toUpperCase()}</span><div><strong>{userEmail}</strong><small>Personal workspace</small></div>
        <form action="/auth/signout" method="POST"><button className="icon-button" aria-label="Sign out"><LogOut size={18} /></button></form>
      </div>
    </div>
  </>
  return <>
    <aside className="desktop-sidebar">{content}</aside>
    <dialog ref={drawer} className="mobile-sidebar" aria-label="Workspace navigation" onCancel={onMobileClose} onClose={onMobileClose} onClick={event => { if (event.target === event.currentTarget) onMobileClose() }}>
      <div className="mobile-sidebar-inner">{content}</div>
    </dialog>
  </>
}
