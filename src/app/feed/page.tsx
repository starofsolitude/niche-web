'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Category = 'Hobby' | 'Comic / Manhwa' | 'Drama' | 'Quote' | 'Music'

interface Entry {
  id: string
  category: Category
  title: string
  note: string | null
  mood: string | null
  created_at: string
}

const CATEGORIES: ('All' | Category)[] = [
  'All',
  'Hobby',
  'Comic / Manhwa',
  'Drama',
  'Quote',
  'Music',
]

export default function FeedPage() {
  const supabase = createClient()
  const router = useRouter()

  const [userEmail, setUserEmail] = useState<string>('')
  const [userId, setUserId] = useState<string>('')
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState<'All' | Category>('All')

  // Form state
  const [category, setCategory] = useState<Category>('Comic / Manhwa')
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [mood, setMood] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.replace('/')
        return
      }

      setUserEmail(user.email ?? '')
      setUserId(user.id)

      const { data } = await supabase
        .from('entries')
        .select('*')
        .order('created_at', { ascending: false })

      setEntries((data as Entry[]) ?? [])
      setLoading(false)
    }

    load()
  }, [router, supabase])

  async function handleAddEntry(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !userId) return

    setSaving(true)
    const { data, error } = await supabase
      .from('entries')
      .insert({
        user_id: userId,
        category,
        title: title.trim(),
        note: note.trim() || null,
        mood: mood.trim() || null,
      })
      .select()
      .single()

    if (!error && data) {
      setEntries((prev) => [data as Entry, ...prev])
      setTitle('')
      setNote('')
      setMood('')
    }
    setSaving(false)
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from('entries').delete().eq('id', id)
    if (!error) {
      setEntries((prev) => prev.filter((item) => item.id !== id))
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.replace('/')
  }

  const filtered =
    activeFilter === 'All'
      ? entries
      : entries.filter((item) => item.category === activeFilter)

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0c0c0d] text-zinc-400 flex items-center justify-center text-sm">
        Opening your niche...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0c0c0d] text-zinc-100 px-4 py-8">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-zinc-100 text-zinc-900 flex items-center justify-center font-bold text-sm">
              N
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight leading-none">
                niche
              </h1>
              <p className="text-xs text-zinc-500 mt-1">{userEmail}</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="text-xs px-3 py-1.5 rounded-full border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-600 transition"
          >
            Sign out
          </button>
        </header>

        {/* New Entry Composer */}
        <form
          onSubmit={handleAddEntry}
          className="bg-[#141416] border border-zinc-800/80 rounded-2xl p-4 space-y-3"
        >
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat as Category)}
                className={`text-xs px-3 py-1 rounded-full transition ${
                  category === cat
                    ? 'bg-zinc-100 text-zinc-900 font-medium'
                    : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:border-zinc-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Title (e.g., Omniscient Reader's Viewpoint, favorite quote...)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full bg-[#0c0c0d] border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
          />

          <textarea
            rows={2}
            placeholder="Your thoughts, favorite line, or episode note..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full bg-[#0c0c0d] border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 resize-none"
          />

          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Mood / tag (optional)"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              className="flex-1 bg-[#0c0c0d] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-zinc-100 text-zinc-900 text-xs font-medium hover:bg-zinc-200 disabled:opacity-50 transition"
            >
              {saving ? 'Saving...' : 'Archive'}
            </button>
          </div>
        </form>

        {/* Filter Bar */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveFilter(cat)}
              className={`text-xs px-3 py-1 rounded-full transition ${
                activeFilter === cat
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Feed List */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-zinc-600 text-sm border border-dashed border-zinc-800 rounded-2xl">
              Nothing archived here yet. Drop your first memory above.
            </div>
          ) : (
            filtered.map((entry) => (
              <article
                key={entry.id}
                className="bg-[#141416] border border-zinc-800/80 rounded-2xl p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                      {entry.category}
                    </span>
                    {entry.mood && (
                      <span className="text-[11px] text-zinc-500">
                        · {entry.mood}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="text-[11px] text-zinc-600 hover:text-red-400 transition"
                  >
                    Delete
                  </button>
                </div>

                <h2 className="text-sm font-medium text-zinc-100">
                  {entry.title}
                </h2>
                {entry.note && (
                  <p className="text-sm text-zinc-400 whitespace-pre-wrap leading-relaxed">
                    {entry.note}
                  </p>
                )}
                <p className="text-[11px] text-zinc-600">
                  {new Date(entry.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  )
}