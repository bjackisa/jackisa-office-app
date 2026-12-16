'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { AuthShell } from '@/components/auth/auth-shell'
import { ContinueWithJackisa } from '@/components/continue-with-jackisa'
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)

  const redirectAfterAuth = useCallback(async () => {
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error || !user) {
      setCheckingAuth(false)
      return
    }

    const { data: profile } = await supabase.from('users').select('id').eq('id', user.id).maybeSingle()
    if (!profile) {
      const fallbackName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'User'
      await supabase.from('users').upsert(
        { id: user.id, email: user.email || '', full_name: fallbackName, role: 'company_admin' },
        { onConflict: 'id' }
      )
    }

    const { data: employee } = await supabase
      .from('company_employees')
      .select('id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle()

    router.replace(employee ? '/app' : '/auth/verify?mode=complete-profile')
  }, [router])

  useEffect(() => {
    redirectAfterAuth().finally(() => setCheckingAuth(false))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') redirectAfterAuth()
    })
    return () => subscription.unsubscribe()
  }, [redirectAfterAuth])

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setInfo(null)
    setLoading(true)
    try {
      if (!email || !password) {
        setError('Enter your email and password to continue.')
        return
      }
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })
      if (authError) {
        const message = authError.message || 'Login failed'
        if (/confirm|verified|confirm your email/i.test(message)) setError('Confirm your email before signing in.')
        else if (/invalid login credentials/i.test(message)) setError('That email and password do not match.')
        else setError(message)
        return
      }
      await redirectAfterAuth()
    } catch {
      setError('Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (!email) {
      setError('Enter your email first.')
      return
    }
    const { error } = await supabase.auth.resend({ type: 'signup', email })
    if (error) setError(error.message)
    else setInfo('Verification email sent. Check your inbox, then sign in.')
  }

  if (checkingAuth) return null

  return (
    <AuthShell>
      <div className="mb-7">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Welcome back</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sign in to your workspace.</p>
      </div>

      {info ? (
        <div className="mb-5 flex gap-2.5 rounded-lg border border-info/15 bg-info-soft p-3 text-info">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="text-xs leading-relaxed">{info}</p>
        </div>
      ) : null}
      {error ? (
        <div className="mb-5 flex gap-2.5 rounded-lg border border-danger/15 bg-danger-soft p-3 text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="text-xs leading-relaxed">
            {error}
            {/confirm/i.test(error) ? (
              <button type="button" onClick={handleResend} className="ml-1 font-semibold underline underline-offset-2">Resend email</button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-line bg-surface p-6 shadow-1">
      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-[12px] font-medium text-foreground">Email</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <Input id="email" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={loading} className="h-11 pl-9 text-[13px]" />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="text-[12px] font-medium text-foreground">Password</label>
            <Link href="/auth/forgot-password" className="text-[11px] font-medium text-primary hover:underline">Forgot password?</Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <Input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" value={password} onChange={(event) => setPassword(event.target.value)} required disabled={loading} className="h-11 pl-9 pr-10 text-[13px]" />
            <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-faint transition-colors hover:text-foreground" aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <label className="flex items-center gap-2 text-[12px] text-muted-foreground">
          <Checkbox defaultChecked /> Keep me signed in
        </label>

        <Button type="submit" disabled={loading} className="h-11 w-full text-[13px] font-semibold">
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[10px] uppercase tracking-[0.08em] text-faint">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <ContinueWithJackisa redirect={`${typeof window !== 'undefined' ? window.location.origin : ''}/auth/callback`} />

      <p className="mt-6 text-center text-[12px] text-muted-foreground">
        New to Jackisa Office? <Link href="/auth/register" className="font-semibold text-primary hover:underline">Create an account</Link>
      </p>
      </div>
    </AuthShell>
  )
}
