import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardShell } from '@/components/DashboardShell'
import { query } from '@/lib/db'
import type { OperationalPersona } from '@/lib/navigation'

export const metadata = { title: 'Dashboard | Smart Farm OS' }

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/login')
  }

  // Load user onboarding and persona status
  let persona: OperationalPersona = 'broadacre_crops'
  let enabledModules: string[] | undefined = undefined

  try {
    const userRes = await query(
      'SELECT onboarding_completed, active_persona FROM public.users WHERE id = $1',
      [user.id]
    )
    const userData = userRes.rows[0]
    if (userData) {
      if (!userData.onboarding_completed) {
        redirect('/onboarding')
      }
      if (userData.active_persona) {
        persona = userData.active_persona as OperationalPersona
      }
    }

    const settingsRes = await query(
      'SELECT enabled_modules FROM public.tenant_persona_settings WHERE user_id = $1',
      [user.id]
    )
    if (settingsRes.rowCount && settingsRes.rowCount > 0) {
      const raw = settingsRes.rows[0].enabled_modules
      if (Array.isArray(raw)) enabledModules = raw
    }
  } catch (err) {
    // If table not yet migrated or during tests without onboarding, fallback gracefully
    if ((err as any)?.digest?.includes('NEXT_REDIRECT')) throw err
  }

  const userEmail = user.fullName || user.email || 'Farmer'

  return (
    <DashboardShell
      userEmail={userEmail}
      persona={persona}
      enabledModules={enabledModules}
    >
      {children}
    </DashboardShell>
  )
}
