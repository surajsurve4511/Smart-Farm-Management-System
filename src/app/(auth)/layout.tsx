/** Shared onboarding story and form layout. Codex, 2026-10-26. */
import Image from 'next/image'
import { Sprout } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect('/dashboard')
  return <div className="auth-page">
    <aside className="auth-story"><Brand inverse /><div className="auth-story-copy"><span className="eyebrow">A FRESH START FOR YOUR FARM</span><h2>A little care.<br />A lot of<br /><em>possibility.</em></h2><p>Your fields, your daily discoveries, and your plans for what comes next. All together in Farm OS.</p></div><div className="auth-story-art"><Image src="/farm-landscape.svg" width={760} height={580} alt="Colorful fields and a farmhouse beneath a sunny sky" preload /></div><p className="auth-story-note"><Sprout size={17} />Made for the way you grow.</p></aside>
    <main className="auth-content"><Brand />{children}</main>
  </div>
}
