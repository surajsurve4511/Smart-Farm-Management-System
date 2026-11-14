'use client'

/** Farmer onboarding, preserving the existing registration contract. Codex, 2026-10-26. */
import { useState } from 'react'
import { useClientReady } from '@/lib/use-client-ready'
import Link from 'next/link'
import { ArrowRight, Loader2 } from 'lucide-react'
import { signupAction } from '@/app/(auth)/actions'
import { INDIAN_STATES } from '@/lib/constants'

export default function SignupPage() {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '', state: 'Maharashtra', district: '', village: '', landHolding: '', farmingType: 'mixed' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const ready = useClientReady()
  const update = (key: keyof typeof form, value: string) => setForm(previous => ({ ...previous, [key]: value }))

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    if (form.password !== form.confirmPassword) { setError('Your passwords don’t match. Please check them and try again.'); return }
    if (form.password.length < 6) { setError('Choose a password with at least 6 characters.'); return }
    setLoading(true)
    try {
      const result = await signupAction(form)
      if (result?.error) setError(result.error === 'An account with this email already exists' ? 'This email already has an account. Sign in to continue.' : 'We couldn’t create your account. Please check your details and try again.')
      else {
        const params = new URLSearchParams(window.location.search)
        const personaParam = params.get('persona')
        window.location.href = personaParam ? `/onboarding?persona=${encodeURIComponent(personaParam)}` : '/onboarding'
      }
    } catch { setError('We couldn’t connect. Please try again in a moment.') }
    finally { setLoading(false) }
  }

  return <div className="auth-form-wrap"><span className="eyebrow">LET’S GROW SOMETHING GOOD</span><h1>Make it your own<span className="purple-text">.</span></h1><p className="auth-subtitle">Start with you. We’ll make room for your farm next.</p>
    {error && <div className="auth-error" role="alert">{error}</div>}
    <form className="auth-form" onSubmit={handleSubmit}>
      <label className="auth-field"><span>Your name</span><input disabled={!ready || loading} autoComplete="name" value={form.fullName} onChange={event => update('fullName', event.target.value)} placeholder="Full name" required /></label>
      <label className="auth-field"><span>Email address</span><input disabled={!ready || loading} type="email" autoComplete="email" value={form.email} onChange={event => update('email', event.target.value)} placeholder="you@example.com" required /></label>
      <div className="form-columns"><label className="auth-field"><span>Password</span><input disabled={!ready || loading} type="password" autoComplete="new-password" minLength={6} value={form.password} onChange={event => update('password', event.target.value)} placeholder="At least 6 characters" required /></label><label className="auth-field"><span>Confirm password</span><input disabled={!ready || loading} type="password" autoComplete="new-password" minLength={6} value={form.confirmPassword} onChange={event => update('confirmPassword', event.target.value)} placeholder="One more time" required /></label></div>
      <label className="auth-field"><span>Your state</span><select disabled={!ready || loading} value={form.state} onChange={event => update('state', event.target.value)}>{INDIAN_STATES.map(state => <option key={state}>{state}</option>)}</select></label>
      <details className="auth-optional"><summary>Add a little about your farm (optional)</summary><div><div className="form-columns"><label className="auth-field"><span>District</span><input disabled={!ready || loading} value={form.district} onChange={event => update('district', event.target.value)} /></label><label className="auth-field"><span>Village</span><input disabled={!ready || loading} value={form.village} onChange={event => update('village', event.target.value)} /></label></div><label className="auth-field"><span>Land holding in acres</span><input disabled={!ready || loading} type="number" min="0" step="0.01" value={form.landHolding} onChange={event => update('landHolding', event.target.value)} placeholder="e.g. 5.5" /></label><fieldset><legend>Farming approach</legend><div className="farming-options">{['organic', 'conventional', 'mixed'].map(type => <label key={type}><input disabled={!ready || loading} type="radio" name="farmingType" checked={form.farmingType === type} onChange={() => update('farmingType', type)} /><span className="capitalize">{type}</span></label>)}</div></fieldset></div></details>
      <button className="button button-purple" type="submit" disabled={!ready || loading}>{loading ? <><Loader2 size={17} className="animate-spin" />Making room for you…</> : <>Create my workspace <ArrowRight size={18} /></>}</button>
    </form><p className="auth-switch">Already part of the story? <Link href="/login">Sign in</Link></p>
  </div>
}
