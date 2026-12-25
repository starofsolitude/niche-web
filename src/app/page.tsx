'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Lighting = 'oat' | 'charcoal'
type Accent = 'matcha' | 'peach' | 'lavender'

const ACCENT_MAP: Record<Accent, { swatch: string; bg: string; soft: string; border: string }> = {
  matcha: {
    swatch: '#7da17e',
    bg: 'bg-[#7da17e] text-[#141413]',
    soft: 'bg-[#7da17e]/15',
    border: 'border-[#7da17e]/40',
  },
  peach: {
    swatch: '#d99b82',
    bg: 'bg-[#d99b82] text-[#141413]',
    soft: 'bg-[#d99b82]/15',
    border: 'border-[#d99b82]/40',
  },
  lavender: {
    swatch: '#a799c9',
    bg: 'bg-[#a799c9] text-[#141413]',
    soft: 'bg-[#a799c9]/15',
    border: 'border-[#a799c9]/40',
  },
}

const PREFS_KEY = 'niche_corner_prefs_v1'

export default function AuthPage() {
  const supabase = createClient()
  const router = useRouter()

  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const [lighting, setLighting] = useState<Lighting>('charcoal')
  const [accentKey, setAccentKey] = useState<Accent>('lavender')

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as { lighting?: Lighting; accent?: Accent }
        if (parsed.lighting === 'oat' || parsed.lighting === 'charcoal') {
          setLighting(parsed.lighting)
        }
        if (parsed.accent && parsed.accent in ACCENT_MAP) {
          setAccentKey(parsed.accent)
        }
      }
    } catch {
      // Ignore storage errors
    }

    async function checkUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        router.replace('/feed')
        return
      }
      setCheckingSession(false)
    }

    checkUser()
  }, [router, supabase])

  const isLight = lighting === 'oat'
  const accent = ACCENT_MAP[accentKey]

  const t = {
    page: isLight ? 'bg-[#f4f1ec] text-[#221f1c]' : 'bg-[#121114] text-[#f0ede8]',
    card: isLight
      ? 'bg-[#fcfaf7]/95 border-[#e6e0d6] shadow-[0_12px_40px_rgba(34,31,28,0.08)]'
      : 'bg-[#1b1a1f]/95 border-[#2b2932] shadow-[0_16px_48px_rgba(0,0,0,0.45)]',
    subtle: isLight
      ? 'bg-[#ece7df] border-[#dfd8cc]'
      : 'bg-[#16151a] border-[#27252d]',
    input: isLight
      ? 'bg-[#f4f1ec] border-[#ded8cd] text-[#221f1c] placeholder:text-[#8f877b] focus:border-[#a39a8c]'
      : 'bg-[#121114] border-[#2e2c36] text-[#f0ede8] placeholder:text-[#6f6b77] focus:border-[#595566]',
    muted: isLight ? 'text-[#736c62]' : 'text-[#8e8a96]',
  }

  function toggleLighting() {
    const next: Lighting = isLight ? 'charcoal' : 'oat'
    setLighting(next)
    try {
      const saved = localStorage.getItem(PREFS_KEY)
      const parsed = saved ? JSON.parse(saved) : {}
      localStorage.setItem(PREFS_KEY, JSON.stringify({ ...parsed, lighting: next }))
    } catch {
      // Ignore storage errors
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setMessage(null)
    setLoading(true)

    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        setError(error.message)
        setLoading(false)
        return
      }

      router.replace('/feed')
      router.refresh()
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      })

      if (error) {
        setError(error.message)
        setLoading(false)
        return
      }

      if (data.session) {
        router.replace('/feed')
        router.refresh()
      } else {
        setMessage('Account created! Check your inbox to confirm your email, then sign in.')
        setMode('signin')
      }
    }

    setLoading(false)
  }

  if (checkingSession) {
    return (
      <div className={`min-h-screen ${t.page} flex items-center justify-center text-sm`}>
        <div className="flex items-center gap-2.5">
          <span
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ backgroundColor: accent.swatch }}
          />
          Opening your corner...
        </div>
      </div>
    )
  }

  return (
    <div
      className={`min-h-screen ${t.page} transition-colors duration-300 relative overflow-x-clip flex items-center justify-center px-5 py-12`}
    >
      {/* Subtle ambient glow matching selected accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-96 opacity-20 blur-3xl"
        style={{
          background: `radial-gradient(ellipse 55% 45% at 50% 0%, ${accent.swatch}, transparent)`,
        }}
      />

      {/* Lighting toggle */}
      <button
        type="button"
        onClick={toggleLighting}
        aria-label="Toggle room lighting"
        className={`fixed top-5 right-5 w-9 h-9 rounded-full border text-xs flex items-center justify-center transition ${t.subtle}`}
      >
        {isLight ? '☾' : '☀'}
      </button>

      <div className="relative w-full max-w-sm space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-3">
          <div
            className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center font-bold text-xl text-[#141413] shadow-sm"
            style={{ backgroundColor: accent.swatch }}
          >
            n
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">niche</h1>
            <p className={`text-xs ${t.muted}`}>
              your quiet corner for dramas, comics, hobbies &amp; quotes
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <form
          onSubmit={handleSubmit}
          className={`rounded-3xl border p-6 space-y-4 backdrop-blur-sm ${t.card}`}
        >
          {/* Mode switcher */}
          <div className={`grid grid-cols-2 gap-1 p-1 rounded-2xl border ${t.subtle}`}>
            <button
              type="button"
              onClick={() => {
                setMode('signin')
                setError(null)
                setMessage(null)
              }}
              className={`text-xs py-2 rounded-xl font-medium transition ${
                mode === 'signin'
                  ? isLight
                    ? 'bg-[#fcfaf7] shadow-sm text-[#221f1c]'
                    : 'bg-[#26242d] text-[#f0ede8]'
                  : t.muted
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setError(null)
                setMessage(null)
              }}
              className={`text-xs py-2 rounded-xl font-medium transition ${
                mode === 'signup'
                  ? isLight
                    ? 'bg-[#fcfaf7] shadow-sm text-[#221f1c]'
                    : 'bg-[#26242d] text-[#f0ede8]'
                  : t.muted
              }`}
            >
              Create account
            </button>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className={`text-xs font-medium ${t.muted}`}>Email</label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full rounded-2xl border px-4 py-2.5 text-sm outline-none transition ${t.input}`}
              />
            </div>

            <div className="space-y-1.5">
              <label className={`text-xs font-medium ${t.muted}`}>Password</label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full rounded-2xl border px-4 py-2.5 text-sm outline-none transition ${t.input}`}
              />
            </div>
          </div>

          {error && (
            <p className="text-xs rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400 px-3.5 py-2.5">
              {error}
            </p>
          )}

          {message && (
            <p
              className={`text-xs rounded-2xl border px-3.5 py-2.5 ${accent.soft} ${accent.border}`}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full rounded-2xl py-3 text-sm font-semibold active:scale-[0.99] disabled:opacity-50 transition shadow-sm ${accent.bg}`}
          >
            {loading
              ? mode === 'signin'
                ? 'Stepping in...'
                : 'Setting up your corner...'
              : mode === 'signin'
                ? 'Step into my corner →'
                : 'Create my corner →'}
          </button>
        </form>

        <p className={`text-center text-[11px] ${t.muted}`}>
          Private by default · Close Circle friendly
        </p>
      </div>
    </div>
  )
}
