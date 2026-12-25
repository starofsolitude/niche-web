'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function NicheLoginPage() {
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const { error } = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setMessage(error.message)
    } else if (isSignUp) {
      setMessage('Check your email to confirm your account, or sign in if confirmation is off.')
    } else {
      setMessage('Signed in successfully!')
    }
    setLoading(false)
  }

  return (
    <main className="min-h-screen bg-[#0c0c0e] text-zinc-100 flex items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-3xl bg-zinc-900/70 border border-zinc-800/80 p-8 shadow-2xl backdrop-blur">
        {/* Glossy dark squircle N icon */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-zinc-700 via-zinc-900 to-black border border-zinc-600/50 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_10px_25px_rgba(0,0,0,0.6)] flex items-center justify-center mb-4">
            <span className="text-3xl font-semibold tracking-tight text-white">N</span>
          </div>
          <h1 className="text-2xl font-medium tracking-tight">niche</h1>
          <p className="text-sm text-zinc-400 mt-1">Your cozy archive for everything you love</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl bg-zinc-950/80 border border-zinc-800 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl bg-zinc-950/80 border border-zinc-800 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-white text-black font-medium py-2.5 text-sm hover:bg-zinc-200 transition disabled:opacity-50"
          >
            {loading ? 'Working...' : isSignUp ? 'Create account' : 'Sign in'}
          </button>
        </form>

        {message && (
          <p className="mt-4 text-xs text-center text-zinc-300 bg-zinc-800/60 border border-zinc-700/60 rounded-lg p-2.5">
            {message}
          </p>
        )}

        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp)
            setMessage('')
          }}
          className="w-full mt-5 text-xs text-zinc-400 hover:text-zinc-200 transition"
        >
          {isSignUp ? 'Already have an account? Sign in' : "New here? Create an account"}
        </button>
      </div>
    </main>
  )
}
