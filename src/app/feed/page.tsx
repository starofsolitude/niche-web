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

const CATEGORY_STYLES: Record<Category, string> = {
  Hobby: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
  'Comic / Manhwa': 'bg-violet-500/10 text-violet-300 border-violet-500/20',
  Drama: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
  Quote: 'bg-amber-500/10 text-amber-200 border-amber-500/20',
  Music: 'bg-sky-500/10 text-sky-300 border-sky-500/20',
}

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
      <div className="min-h-screen bg-[#111013] text-stone-400 flex items-center justify-center text-sm tracking-wide">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-stone-500 animate-pulse" />
          Opening your niche...
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#111013] text-stone-100 relative overflow-x-clip">
      {/* Subtle warm ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(217,179,140,0.09),transparent)]"
      />

      <div className="relative max-w-2xl mx-auto px-5 sm:px-6 py-10 sm:py-12 space-y-8">
        {/* Header */}
        <header className="flex items-center justify-between gap-4 pb-5 border-b border-stone-800/70">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-br from-stone-100 to-stone-300 text-[#111013] flex items-center justify-center font-semibold text-base shadow-sm">
              n
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-tight leading-tight text-stone-100">
                niche
              </h1>
              <p className="text-xs text-stone-400/80 truncate mt-0.5">
                {userEmail}
              </p>
            </div>
          </div>

          <button
            onClick={handleSignOut}
            className="shrink-0 text-xs px-3.5 py-2 rounded-full border border-stone-800 bg-stone-900/50 text-stone-300 hover:text-stone-100 hover:border-stone-600 hover:bg-stone-800/70 transition"
          >
            Sign out
          </button>
        </header>

        {/* New Entry Composer */}
        <form
          onSubmit={handleAddEntry}
          className="bg-[#18171c]/90 backdrop-blur-sm border border-stone-800/80 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_8px_30px_rgba(0,0,0,0.28)]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-400 tracking-wide">
              Save something to your archive
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.filter((c) => c !== 'All').map((cat) => {
              const isSelected = category === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat as Category)}
                  className={`text-xs px-3.5 py-1.5 rounded-full border transition ${
                    isSelected
                      ? 'bg-stone-100 text-[#111013] border-stone-100 font-medium shadow-sm'
                      : 'bg-stone-900/60 text-stone-400 border-stone-800 hover:border-stone-600 hover:text-stone-200'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          <div className="space-y-3">
            <input
              type="text"
              placeholder="Title (e.g., Omniscient Reader's Viewpoint, a line that stayed...)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full bg-[#111013]/80 border border-stone-800/90 rounded-2xl px-4 py-3 text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-stone-500 transition"
            />

            <textarea
              rows={3}
              placeholder="Your thoughts, favorite quote, or episode note..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-[#111013]/80 border border-stone-800/90 rounded-2xl px-4 py-3 text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-stone-500 resize-none leading-relaxed transition"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
            <input
              type="text"
              placeholder="Mood or tag (e.g., late night, comforting)"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              className="flex-1 bg-[#111013]/80 border border-stone-800/90 rounded-2xl px-4 py-2.5 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-stone-500 transition"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-2xl bg-stone-100 text-[#111013] text-xs font-semibold hover:bg-white active:scale-[0.98] disabled:opacity-50 transition shadow-sm"
            >
              {saving ? 'Archiving...' : 'Archive'}
            </button>
          </div>
        </form>

        {/* Filter Bar + Entry Count */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveFilter(cat)}
                  className={`text-xs px-3 py-1.5 rounded-full transition ${
                    activeFilter === cat
                      ? 'bg-stone-800 text-stone-100 font-medium'
                      : 'text-stone-500 hover:text-stone-300 hover:bg-stone-900/60'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <span className="text-[11px] text-stone-500 tabular-nums px-1">
              {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          {/* Feed List */}
          <div className="space-y-4">
            {filtered.length === 0 ? (
              <div className="text-center py-16 px-6 text-stone-400 bg-[#18171c]/50 border border-dashed border-stone-800 rounded-3xl space-y-1.5">
                <p className="text-sm font-medium text-stone-300">
                  Your shelf is quiet here.
                </p>
                <p className="text-xs text-stone-500">
                  Drop your first memory, quote, or obsession in the box above.
                </p>
              </div>
            ) : (
              filtered.map((entry) => {
                const isQuote = entry.category === 'Quote'
                return (
                  <article
                    key={entry.id}
                    className="group bg-[#18171c]/90 border border-stone-800/80 hover:border-stone-700/90 rounded-3xl p-5 sm:p-6 space-y-3 transition duration-200 shadow-[0_4px_20px_rgba(0,0,0,0.2)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${CATEGORY_STYLES[entry.category]}`}
                        >
                          {entry.category}
                        </span>
                        {entry.mood && (
                          <span className="text-[11px] text-stone-400 bg-stone-900/80 px-2.5 py-0.5 rounded-full border border-stone-800/70">
                            {entry.mood}
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => handleDelete(entry.id)}
                        className="text-[11px] text-stone-600 hover:text-rose-400 transition sm:opacity-60 sm:group-hover:opacity-100"
                      >
                        Delete
                      </button>
                    </div>

                    <div className={isQuote ? 'border-l-2 border-amber-400/40 pl-4 py-0.5 space-y-2' : 'space-y-2'}>
                      <h2
                        className={`text-[15px] font-medium text-stone-100 leading-snug ${
                          isQuote ? 'italic' : ''
                        }`}
                      >
                        {entry.title}
                      </h2>
                      {entry.note && (
                        <p className="text-sm text-stone-400 whitespace-pre-wrap leading-relaxed">
                          {entry.note}
                        </p>
                      )}
                    </div>

                    <p className="text-[11px] text-stone-500 pt-1">
                      {new Date(entry.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </article>
                )
              })
            )}
          </div>
        </section>
      </div>
    </div>
  )
}