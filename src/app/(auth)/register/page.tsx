'use client'
// src/app/(auth)/register/page.tsx
// Part 2: Registration → Character creation flow

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import CharacterCreator from '../../components/game/CharacterCreator'
import type { CharacterClass } from '../../types/user'

type Step = 'account' | 'character'

interface AccountData { name: string; email: string; password: string }

export default function RegisterPage() {
  const router = useRouter()
  const [step, setStep]           = useState<Step>('account')
  const [accountData, setAccData] = useState<AccountData | null>(null)
  const [error, setError]         = useState('')
  const [loading, setLoading]     = useState(false)

  // ── Step 1: Account form ──────────────────────────────────────────────────

  const handleAccountSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    const form = new FormData(e.currentTarget)
    const name     = (form.get('name')     as string).trim()
    const email    = (form.get('email')    as string).trim()
    const password = (form.get('password') as string)
    const confirm  = (form.get('confirm')  as string)

    if (password.length < 8) { setError('Password must be at least 8 characters'); return }
    if (password !== confirm) { setError('Passwords do not match'); return }

    setAccData({ name, email, password })
    setStep('character')
  }

  // ── Step 2: Character created → register user + character in DB ───────────

  const handleCharacterComplete = async (data: {
    name: string; class: CharacterClass; avatarId: string
  }) => {
    if (!accountData) return
    setLoading(true)
    setError('')

    try {
      // 1. Create user account
      const userRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...accountData }),
      })
      if (!userRes.ok) {
        const err = await userRes.json()
        throw new Error(err.error ?? 'Registration failed')
      }

      // 2. Sign in
      await signIn('credentials', {
        email: accountData.email,
        password: accountData.password,
        redirect: false,
      })

      // 3. Create character
      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      router.push('/game')
    } catch (err) {
      setError((err as Error).message)
      setStep('account')
    } finally {
      setLoading(false)
    }
  }

  if (step === 'character') {
    return <CharacterCreator onComplete={handleCharacterComplete} />
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🗺️</div>
          <h1 className="font-display text-3xl font-bold text-amber-400">Begin Your Quest</h1>
          <p className="text-slate-400 text-sm mt-1">Create your account, then build your hero</p>
        </div>

        <div className="rpg-card p-8 space-y-6">
          {/* Step indicator */}
          <div className="flex items-center justify-center gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center font-bold text-xs">1</div>
              <span className="text-amber-400 font-medium">Account</span>
            </div>
            <div className="w-8 h-px bg-slate-700" />
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-full bg-slate-700 text-slate-400 flex items-center justify-center font-bold text-xs">2</div>
              <span>Character</span>
            </div>
          </div>

          {/* Google OAuth shortcut */}
          <button
            onClick={() => signIn('google', { callbackUrl: '/register?step=character' })}
            className="rpg-btn-secondary w-full flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Sign up with Google
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-700" />
            <span className="text-slate-500 text-xs">or</span>
            <div className="flex-1 h-px bg-slate-700" />
          </div>

          <form onSubmit={handleAccountSubmit} className="space-y-4">
            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="bg-red-500/10 border border-red-500/40 rounded-xl px-4 py-3 text-red-300 text-sm">
                {error}
              </motion.div>
            )}

            <div>
              <label className="block text-slate-400 text-sm mb-1.5" htmlFor="name">Display Name</label>
              <input id="name" name="name" type="text" placeholder="Your name" required className="rpg-input" />
            </div>
            <div>
              <label className="block text-slate-400 text-sm mb-1.5" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" placeholder="hero@example.com" required className="rpg-input" />
            </div>
            <div>
              <label className="block text-slate-400 text-sm mb-1.5" htmlFor="password">Password</label>
              <input id="password" name="password" type="password" placeholder="8+ characters" minLength={8} required className="rpg-input" />
            </div>
            <div>
              <label className="block text-slate-400 text-sm mb-1.5" htmlFor="confirm">Confirm Password</label>
              <input id="confirm" name="confirm" type="password" placeholder="••••••••" required className="rpg-input" />
            </div>

            <button type="submit" disabled={loading} className="rpg-btn-primary w-full">
              {loading ? 'Creating account...' : 'Continue to Character →'}
            </button>
          </form>

          <p className="text-center text-slate-500 text-sm">
            Already have an account?{' '}
            <Link href="/login" className="text-amber-400 hover:text-amber-300 font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
