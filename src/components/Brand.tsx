/** Shared Farm OS wordmark. Maintained by Codex, 2026-10-25. */
import Link from 'next/link'
import { Sprout } from 'lucide-react'

export function Brand({ href = '/', inverse = false }: { href?: string; inverse?: boolean }) {
  return <Link href={href} className={`brand ${inverse ? 'brand-inverse' : ''}`} aria-label="Farm OS home">
    <span className="brand-mark"><Sprout size={24} strokeWidth={2.5} /></span>
    <span>farm<span className="brand-os">os</span><span className="brand-dot">.</span></span>
  </Link>
}
