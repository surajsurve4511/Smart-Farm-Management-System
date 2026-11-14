'use client'

/** Accessible sign-in form using the existing authentication action. Codex, 2026-10-26. */
import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Eye, EyeOff, Loader2, Plus } from 'lucide-react'
import { loginAction } from '@/app/(auth)/actions'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await loginAction({ email, password })
      if (result?.error) setError('We couldn’t sign you in. Check your email and password, then try again.')
      else { window.location.href = '/dashboard' }
    } catch { setError('We couldn’t connect. Please try again in a moment.') }
    finally { setLoading(false) }
  }

  return <div className="auth-form-wrap">
    <span className="eyebrow">YOUR NEXT GOOD SEASON STARTS HERE</span><h1>Welcome back<span className="purple-text">.</span></h1><p className="auth-subtitle">A fresh day. A familiar place.<br />Sign in and see how things are growing.</p>
    {error && <div className="auth-error" role="alert">{error}</div>}
    <form className="auth-form" onSubmit={handleSubmit}>
      <label className="auth-field"><span>Email address</span><input disabled={loading} type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
      <label className="auth-field"><span>Password</span><div className="password-field"><input disabled={loading} type={visible ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Your password" required /><button type="button" className="icon-button" onClick={() => setVisible(value => !value)} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
      <button className="button button-purple" disabled={loading} type="submit">{loading ? <><Loader2 size={17} className="animate-spin" />Signing you in…</> : <>Back to my farm <ArrowRight size={18} /></>}</button>
    </form>
    <p className="auth-switch">New around here? <Link href="/signup">Create your account</Link></p>
    <details className="auth-demo"><summary>Just exploring? Try the demo account <Plus size={15} /></summary><p>Fill in the sample account credentials, then select “Back to my farm” to sign in.</p><button type="button" onClick={() => { setEmail('farmer@smartfarm.in'); setPassword('password123'); setError('') }}>Use demo credentials</button></details>
  </div>
}
