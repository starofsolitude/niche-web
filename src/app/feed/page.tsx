'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Lighting = 'oat' | 'charcoal'
type Accent = 'matcha' | 'peach' | 'lavender'
type ShelfCategory = 'Dramas' | 'Comics' | 'Hobbies' | 'My Creations'
type Visibility = 'Only Me' | 'Close Circle' | 'Public'
type SpamMode = 'Screenshots' | 'Quote Card' | '2 AM Ramble'
type NavTab = 'Shelves' | 'Stream' | 'Nooks' | 'Vibe'

interface ShelfItem {
  id: string
  title: string
  category: ShelfCategory
  unit: string
  current: number
  total: number
  subtitle: string
}

interface Entry {
  id: string
  category: string
  title: string
  note: string | null
  mood: string | null
  created_at: string
}

interface UserPrefs {
  onboarded: boolean
  displayName: string
  handle: string
  bio: string
  lighting: Lighting
  accent: Accent
  shelves: ShelfItem[]
  inviteCode: string
}

const ACCENT_MAP: Record<
  Accent,
  { name: string; swatch: string; bg: string; soft: string; text: string; border: string }
> = {
  matcha: {
    name: 'Matcha',
    swatch: '#7da17e',
    bg: 'bg-[#7da17e] text-[#141413]',
    soft: 'bg-[#7da17e]/15',
    text: 'text-[#6c8f6d]',
    border: 'border-[#7da17e]/40',
  },
  peach: {
    name: 'Peach',
    swatch: '#d99b82',
    bg: 'bg-[#d99b82] text-[#141413]',
    soft: 'bg-[#d99b82]/15',
    text: 'text-[#c98468]',
    border: 'border-[#d99b82]/40',
  },
  lavender: {
    name: 'Lavender',
    swatch: '#a799c9',
    bg: 'bg-[#a799c9] text-[#141413]',
    soft: 'bg-[#a799c9]/15',
    text: 'text-[#9686ba]',
    border: 'border-[#a799c9]/40',
  },
}

const STARTER_SHELVES: ShelfItem[] = [
  {
    id: 'lovely-runner',
    title: 'Lovely Runner',
    category: 'Dramas',
    unit: 'Ep',
    current: 8,
    total: 16,
    subtitle: 'w/ chamomile tea',
  },
  {
    id: 'seasons-of-blossom',
    title: 'Seasons of Blossom',
    category: 'Comics',
    unit: 'Ch',
    current: 42,
    total: 120,
    subtitle: 'slow-burn webtoon',
  },
  {
    id: 'midnight-diner',
    title: 'Midnight Diner',
    category: 'Dramas',
    unit: 'Ep',
    current: 4,
    total: 10,
    subtitle: 'comfort watch',
  },
  {
    id: 'rainy-crochet-log',
    title: 'Rainy Crochet Log',
    category: 'Hobbies',
    unit: 'Row',
    current: 1,
    total: 36,
    subtitle: 'work in progress',
  },
  {
    id: 'quiet-cafe-sketches',
    title: 'Quiet Café Sketches',
    category: 'My Creations',
    unit: 'Page',
    current: 7,
    total: 20,
    subtitle: 'Procreate Doodles',
  },
]

const MOCK_SCENES = [
  { id: 'umbrella', label: 'Umbrella scene', gradient: 'from-[#1f2940] via-[#3e3858] to-[#c9a97f]' },
  { id: 'sunset', label: 'OST swells', gradient: 'from-[#5e3a33] via-[#a36c57] to-[#e0c4a3]' },
  { id: 'sketch', label: 'Cafe window', gradient: 'from-[#5c6d63] via-[#9bb09c] to-[#d9e0d3]' },
  { id: 'night', label: '2 AM scroll', gradient: 'from-[#191820] via-[#2b2738] to-[#4e4663]' },
  { id: 'rain', label: 'Rainy bus', gradient: 'from-[#28333a] via-[#4c5e69] to-[#98aab5]' },
  { id: 'diary', label: 'Open notebook', gradient: 'from-[#4d433a] via-[#8c7b6b] to-[#d4c4b4]' },
]

const DEFAULT_PREFS: UserPrefs = {
  onboarded: false,
  displayName: 'Maya',
  handle: '@maya.tea',
  bio: 'collecting quiet dramas, slow-burn webtoons, & half-finished crochet frogs.',
  lighting: 'charcoal',
  accent: 'lavender',
  shelves: [STARTER_SHELVES[0], STARTER_SHELVES[3], STARTER_SHELVES[4]],
  inviteCode: 'maya-7k2m',
}

const PREFS_KEY = 'niche_corner_prefs_v1'

export default function FeedPage() {
  const supabase = createClient()
  const router = useRouter()

  const [userEmail, setUserEmail] = useState('')
  const [userId, setUserId] = useState('')
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)

  // Preferences & onboarding
  const [prefs, setPrefs] = useState<UserPrefs>(DEFAULT_PREFS)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [shelfTab, setShelfTab] = useState<ShelfCategory>('Dramas')
  const [customShelfTitle, setCustomShelfTitle] = useState('')

  // App navigation & UI
  const [activeTab, setActiveTab] = useState<NavTab>('Shelves')
  const [searchQuery, setSearchQuery] = useState('')
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({})
  const [copiedInvite, setCopiedInvite] = useState(false)

  // Quick-Spam Modal state
  const [isSpamOpen, setIsSpamOpen] = useState(false)
  const [spamMode, setSpamMode] = useState<SpamMode>('Screenshots')
  const [spamShelfId, setSpamShelfId] = useState('')
  const [spamEp, setSpamEp] = useState('9')
  const [spamScene, setSpamScene] = useState(MOCK_SCENES[0].id)
  const [spamQuote, setSpamQuote] = useState('')
  const [spamCaption, setSpamCaption] = useState('')
  const [spamVisibility, setSpamVisibility] = useState<Visibility>('Close Circle')
  const [spamSpoiler, setSpamSpoiler] = useState(true)
  const [saving, setSaving] = useState(false)

  // Load saved prefs + Supabase user & entries
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<UserPrefs>
        setPrefs((prev) => ({ ...prev, ...parsed }))
      }
    } catch {
      // Ignore storage errors
    }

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

  // Persist prefs locally
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    } catch {
      // Ignore storage errors
    }
  }, [prefs])

  const accent = ACCENT_MAP[prefs.accent]
  const isLight = prefs.lighting === 'oat'

  // Theme tokens
  const t = {
    page: isLight ? 'bg-[#f4f1ec] text-[#221f1c]' : 'bg-[#121114] text-[#f0ede8]',
    card: isLight
      ? 'bg-[#fcfaf7] border-[#e6e0d6]'
      : 'bg-[#1b1a1f] border-[#2b2932]',
    subtleCard: isLight
      ? 'bg-[#ece7df] border-[#dfd8cc]'
      : 'bg-[#16151a] border-[#27252d]',
    input: isLight
      ? 'bg-[#f4f1ec] border-[#ded8cd] text-[#221f1c] placeholder:text-[#8f877b]'
      : 'bg-[#121114] border-[#2e2c36] text-[#f0ede8] placeholder:text-[#6f6b77]',
    muted: isLight ? 'text-[#736c62]' : 'text-[#8e8a96]',
    nav: isLight
      ? 'bg-[#fcfaf7]/95 border-[#e6e0d6]'
      : 'bg-[#16151a]/95 border-[#27252d]',
  }

  function toggleStarterShelf(item: ShelfItem) {
    setPrefs((prev) => {
      const exists = prev.shelves.some((s) => s.id === item.id)
      return {
        ...prev,
        shelves: exists
          ? prev.shelves.filter((s) => s.id !== item.id)
          : [...prev.shelves, item],
      }
    })
  }

  function updateShelfProgress(id: string, delta: number) {
    setPrefs((prev) => ({
      ...prev,
      shelves: prev.shelves.map((s) =>
        s.id === id
          ? { ...s, current: Math.max(0, Math.min(s.total, s.current + delta)) }
          : s
      ),
    }))
  }

  function addCustomShelf() {
    const clean = customShelfTitle.trim()
    if (!clean) return
    const unit =
      shelfTab === 'Dramas'
        ? 'Ep'
        : shelfTab === 'Comics'
          ? 'Ch'
          : shelfTab === 'Hobbies'
            ? 'Row'
            : 'Page'
    const newItem: ShelfItem = {
      id: `${clean.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      title: clean,
      category: shelfTab,
      unit,
      current: 1,
      total: 20,
      subtitle: 'just for fun',
    }
    setPrefs((prev) => ({ ...prev, shelves: [newItem, ...prev.shelves] }))
    setCustomShelfTitle('')
  }

  function openSpamModal(shelf?: ShelfItem) {
    const target = shelf ?? prefs.shelves[0]
    if (target) {
      setSpamShelfId(target.id)
      setSpamEp(String(target.current + 1))
    }
    setIsSpamOpen(true)
  }

  async function handleCopyInvite() {
    const link = `https://niche.space/join/${prefs.inviteCode}`
    try {
      await navigator.clipboard.writeText(link)
      setCopiedInvite(true)
      setTimeout(() => setCopiedInvite(false), 1800)
    } catch {
      // Clipboard fallback ignored
    }
  }

  async function handleDropIntoStream(e: React.FormEvent) {
    e.preventDefault()
    if (!userId) return

    const shelf = prefs.shelves.find((s) => s.id === spamShelfId) ?? prefs.shelves[0]
    const label = shelf ? `${shelf.title} (${shelf.category})` : 'General'
    const epTag = spamEp.trim() ? ` · ${shelf?.unit ?? 'Ep'} ${spamEp.trim()}` : ''
    const titleText =
      spamQuote.trim() || `${label}${epTag}`
    const metaTag = [
      spamVisibility,
      spamSpoiler ? 'Spoiler' : 'Safe',
      spamMode,
      spamScene,
    ].join('|')

    setSaving(true)
    const { data, error } = await supabase
      .from('entries')
      .insert({
        user_id: userId,
        category: label,
        title: titleText,
        note: spamCaption.trim() || null,
        mood: metaTag,
      })
      .select()
      .single()

    if (!error && data) {
      setEntries((prev) => [data as Entry, ...prev])
      setSpamQuote('')
      setSpamCaption('')
      setIsSpamOpen(false)
      setActiveTab('Stream')
    }
    setSaving(false)
  }

  async function handleDeleteEntry(id: string) {
    const { error } = await supabase.from('entries').delete().eq('id', id)
    if (!error) {
      setEntries((prev) => prev.filter((item) => item.id !== id))
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.replace('/')
  }

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return entries
    return entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        (e.note ?? '').toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
    )
  }, [entries, searchQuery])

  function parseMeta(mood: string | null) {
    const parts = (mood ?? '').split('|')
    return {
      visibility: (parts[0] || 'Close Circle') as Visibility,
      isSpoiler: parts[1] === 'Spoiler',
      mode: parts[2] || 'Quote Card',
      sceneId: parts[3] || 'umbrella',
    }
  }

  if (loading) {
    return (
      <div className={`min-h-screen ${t.page} flex items-center justify-center text-sm`}>
        Opening your corner...
      </div>
    )
  }

  // -------------------- ONBOARDING (3 STEPS) --------------------
  if (!prefs.onboarded) {
    return (
      <div className={`min-h-screen ${t.page} transition-colors duration-300 px-4 py-8`}>
        <div className="max-w-md mx-auto space-y-6">
          {/* Progress header */}
          <div className="flex items-center gap-3">
            <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${isLight ? 'bg-[#e3ddd2]' : 'bg-[#2a2831]'}`}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${(step / 3) * 100}%`, backgroundColor: accent.swatch }}
              />
            </div>
            <span className={`text-xs tabular-nums ${t.muted}`}>{step} / 3</span>
            <button
              type="button"
              onClick={() => setPrefs((prev) => ({ ...prev, onboarded: true }))}
              className={`text-xs ${t.muted} hover:underline`}
            >
              Skip
            </button>
          </div>

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">make this corner yours</h1>
                <p className={`text-sm mt-1 ${t.muted}`}>
                  You can change all of this anytime — tap lighting &amp; tone to preview live.
                </p>
              </div>

              <div className={`rounded-3xl border p-5 space-y-4 ${t.card}`}>
                <div className="space-y-1.5">
                  <label className={`text-xs font-medium ${t.muted}`}>Display name</label>
                  <input
                    value={prefs.displayName}
                    onChange={(e) => setPrefs((p) => ({ ...p, displayName: e.target.value }))}
                    className={`w-full rounded-2xl border px-4 py-2.5 text-sm outline-none ${t.input}`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={`text-xs font-medium ${t.muted}`}>Handle</label>
                  <input
                    value={prefs.handle}
                    onChange={(e) => setPrefs((p) => ({ ...p, handle: e.target.value }))}
                    className={`w-full rounded-2xl border px-4 py-2.5 text-sm outline-none ${t.input}`}
                  />
                </div>

                <div className="space-y-2">
                  <label className={`text-xs font-medium ${t.muted}`}>Room lighting</label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, lighting: 'oat' }))}
                      className={`text-left rounded-2xl border p-3 transition ${
                        isLight ? `border-2 ${accent.border}` : t.subtleCard
                      }`}
                    >
                      <div className="text-sm font-medium">Daylight Oat</div>
                      <div className={`text-[11px] ${t.muted}`}>Calm cafe morning</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, lighting: 'charcoal' }))}
                      className={`text-left rounded-2xl border p-3 transition ${
                        !isLight ? `border-2 ${accent.border}` : t.subtleCard
                      }`}
                    >
                      <div className="text-sm font-medium">2 AM Binge</div>
                      <div className={`text-[11px] ${t.muted}`}>Warm charcoal</div>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className={`text-xs font-medium ${t.muted}`}>Soft accent tone</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['matcha', 'peach', 'lavender'] as Accent[]).map((key) => {
                      const item = ACCENT_MAP[key]
                      const selected = prefs.accent === key
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setPrefs((p) => ({ ...p, accent: key }))}
                          className={`flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-medium transition ${
                            selected ? `border-2 ${item.border}` : t.subtleCard
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: item.swatch }}
                          />
                          {item.name}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <p className={`text-xs rounded-2xl border p-3 leading-relaxed ${t.subtleCard} ${t.muted}`}>
                  <strong className={isLight ? 'text-[#221f1c]' : 'text-[#f0ede8]'}>
                    Close Circle
                  </strong>{' '}
                  is your default for new dumps. Switch to <em>Only Me</em> or <em>Public</em> on any post anytime.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setStep(2)}
                className={`w-full rounded-2xl py-3.5 text-sm font-semibold transition ${accent.bg}`}
              >
                Next: Add shelves →
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">what&apos;s living in your head?</h1>
                <p className={`text-sm mt-1 ${t.muted}`}>
                  Pick 1–3 obsessions to stock your shelf &amp; arm your spoiler shield.
                </p>
              </div>

              <div className={`rounded-3xl border p-5 space-y-4 ${t.card}`}>
                <div className="flex gap-2">
                  <input
                    placeholder="Type a drama, comic, hobby..."
                    value={customShelfTitle}
                    onChange={(e) => setCustomShelfTitle(e.target.value)}
                    className={`flex-1 rounded-2xl border px-3.5 py-2.5 text-sm outline-none ${t.input}`}
                  />
                  <button
                    type="button"
                    onClick={addCustomShelf}
                    className={`px-4 rounded-2xl text-xs font-semibold ${accent.bg}`}
                  >
                    + Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['Dramas', 'Comics', 'Hobbies', 'My Creations'] as ShelfCategory[]).map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setShelfTab(cat)}
                        className={`text-xs px-3 py-1.5 rounded-full transition ${
                          shelfTab === cat ? accent.bg + ' font-medium' : t.muted
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {STARTER_SHELVES.map((item) => {
                    const selected = prefs.shelves.some((s) => s.id === item.id)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleStarterShelf(item)}
                        className={`text-xs px-3 py-1.5 rounded-full border transition ${
                          selected ? `${accent.soft} ${accent.border} font-medium` : t.subtleCard
                        }`}
                      >
                        {selected ? '✓ ' : '+ '}
                        {item.title}
                      </button>
                    )
                  })}
                </div>

                <div className="space-y-2.5 pt-2">
                  <div className={`text-xs font-medium ${t.muted}`}>
                    Your starter shelf ({prefs.shelves.length} added):
                  </div>
                  {prefs.shelves.map((s) => (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border p-3 ${t.subtleCard}`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{s.title}</div>
                        <div className={`text-[11px] ${t.muted}`}>
                          blurs anything past {s.unit} {s.current}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateShelfProgress(s.id, -1)}
                          className={`w-7 h-7 rounded-full border text-xs ${t.card}`}
                        >
                          −
                        </button>
                        <span className="text-xs font-medium tabular-nums min-w-[42px] text-center">
                          {s.unit} {s.current}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateShelfProgress(s.id, 1)}
                          className={`w-7 h-7 rounded-full border text-xs ${t.card}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={`px-5 rounded-2xl border text-sm ${t.card}`}
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className={`flex-1 rounded-2xl py-3.5 text-sm font-semibold ${accent.bg}`}
                >
                  Looks cozy → Continue
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">want to save a seat?</h1>
                <p className={`text-sm mt-1 ${t.muted}`}>
                  niche is quietest with 1–5 friends who obsess over the same things.
                </p>
              </div>

              <div className={`rounded-3xl border p-6 text-center space-y-4 ${t.card}`}>
                <span className={`inline-block text-xs px-3 py-1 rounded-full border ${t.subtleCard} ${t.muted}`}>
                  Private Close Circle
                </span>
                <div className={`rounded-2xl border px-4 py-3 text-sm font-mono ${t.subtleCard}`}>
                  niche.space/join/{prefs.inviteCode}
                </div>
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className={`w-full rounded-2xl border py-3 text-sm font-medium ${t.subtleCard}`}
                >
                  {copiedInvite ? 'Copied invite link ✓' : 'Copy invite link'}
                </button>
                <p className={`text-[11px] ${t.muted}`}>
                  Limit: 5 seats · Pause or revoke anytime
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPrefs((prev) => ({ ...prev, onboarded: true }))}
                className={`w-full rounded-2xl py-3.5 text-sm font-semibold ${accent.bg}`}
              >
                Step into my corner →
              </button>
              <button
                type="button"
                onClick={() => setPrefs((prev) => ({ ...prev, onboarded: true }))}
                className={`w-full text-xs ${t.muted}`}
              >
                I&apos;ll invite later
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // -------------------- MAIN APP --------------------
  const binging = prefs.shelves[0]

  return (
    <div className={`min-h-screen ${t.page} transition-colors duration-300 pb-28`}>
      {/* Top Bar */}
      <header className={`sticky top-0 z-20 border-b backdrop-blur-md ${t.nav}`}>
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm text-[#141413]"
              style={{ backgroundColor: accent.swatch }}
            >
              n
            </div>
            <div>
              <div className="text-sm font-semibold leading-none">niche</div>
              <div className={`text-[11px] mt-0.5 ${t.muted}`}>
                safe space · {prefs.accent}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPrefs((p) => ({
                  ...p,
                  lighting: p.lighting === 'oat' ? 'charcoal' : 'oat',
                }))
              }
              title="Toggle room lighting"
              className={`w-8 h-8 rounded-full border text-xs flex items-center justify-center ${t.subtleCard}`}
            >
              {isLight ? '☾' : '☀'}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className={`text-[11px] px-3 py-1.5 rounded-full border ${t.subtleCard} ${t.muted}`}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-5">
        {/* SHELVES TAB */}
        {activeTab === 'Shelves' && (
          <>
            <section className={`rounded-3xl border p-5 space-y-3 ${t.card}`}>
              <div className="flex items-start gap-3">
                <div
                  className="w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center font-semibold text-base text-[#141413]"
                  style={{ backgroundColor: accent.swatch }}
                >
                  {prefs.displayName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-semibold">
                      {prefs.displayName}&apos;s corner
                    </h2>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${t.subtleCard} ${t.muted}`}>
                      Close Circle default
                    </span>
                  </div>
                  <div className={`text-xs ${t.muted}`}>{prefs.handle}</div>
                  <p className={`text-xs mt-1.5 leading-relaxed ${t.muted}`}>
                    {prefs.bio}
                  </p>
                </div>
              </div>

              {binging && (
                <div className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${t.subtleCard}`}>
                  <div className="text-xs min-w-0 truncate">
                    <span className={t.muted}>Currently binging: </span>
                    <span className="font-medium">{binging.title}</span>{' '}
                    <span className={t.muted}>
                      {binging.unit} {binging.current} / {binging.total}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openSpamModal(binging)}
                    className={`shrink-0 text-[11px] font-medium px-3 py-1.5 rounded-full ${accent.bg}`}
                  >
                    + spam {binging.unit} {binging.current + 1}
                  </button>
                </div>
              )}
            </section>

            <section className="space-y-4">
              {prefs.shelves.map((shelf) => {
                const count = entries.filter((e) =>
                  e.category.toLowerCase().includes(shelf.title.toLowerCase())
                ).length
                const pct = Math.min(100, Math.round((shelf.current / shelf.total) * 100))
                return (
                  <article key={shelf.id} className={`rounded-3xl border overflow-hidden ${t.card}`}>
                    <div
                      className={`h-24 p-4 flex items-start justify-between bg-gradient-to-br ${
                        shelf.category === 'My Creations'
                          ? 'from-[#7d8c7f] via-[#a3b39f] to-[#d9dfd2]'
                          : shelf.category === 'Dramas'
                            ? 'from-[#5c3d35] via-[#a87560] to-[#e0c4a3]'
                            : 'from-[#332f44] via-[#5d5575] to-[#a799c9]'
                      }`}
                    >
                      <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-black/50 text-white backdrop-blur-sm">
                        {shelf.category}
                      </span>
                      <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-black/50 text-white backdrop-blur-sm">
                        {count} {count === 1 ? 'moment' : 'moments'}
                      </span>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold">{shelf.title}</h3>
                          <p className={`text-xs ${t.muted}`}>{shelf.subtitle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openSpamModal(shelf)}
                          className={`text-[11px] px-3 py-1 rounded-full border ${t.subtleCard}`}
                        >
                          + Log
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-[11px] pt-1">
                        <span className={t.muted}>
                          {shelf.unit} {shelf.current} / {shelf.total}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateShelfProgress(shelf.id, -1)}
                            className={`w-6 h-6 rounded-full border text-xs ${t.subtleCard}`}
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={() => updateShelfProgress(shelf.id, 1)}
                            className={`w-6 h-6 rounded-full border text-xs ${t.subtleCard}`}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className={`h-1.5 rounded-full overflow-hidden ${isLight ? 'bg-[#e3ddd2]' : 'bg-[#2a2831]'}`}>
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: accent.swatch }}
                        />
                      </div>
                    </div>
                  </article>
                )
              })}
            </section>
          </>
        )}

        {/* STREAM TAB */}
        {activeTab === 'Stream' && (
          <section className="space-y-4">
            <input
              type="text"
              placeholder="Search your stream..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full rounded-2xl border px-4 py-3 text-sm outline-none ${t.input}`}
            />

            {filteredEntries.length === 0 ? (
              <div className={`rounded-3xl border border-dashed p-10 text-center space-y-2 ${t.card}`}>
                <p className="text-sm font-medium">Your stream is quiet.</p>
                <p className={`text-xs ${t.muted}`}>
                  Tap the <strong>+</strong> button below to drop a quote, screenshot, or 2 AM ramble.
                </p>
              </div>
            ) : (
              filteredEntries.map((entry) => {
                const meta = parseMeta(entry.mood)
                const isBlurred = meta.isSpoiler && !revealedSpoilers[entry.id]
                const scene = MOCK_SCENES.find((s) => s.id === meta.sceneId) ?? MOCK_SCENES[0]

                return (
                  <article key={entry.id} className={`rounded-3xl border overflow-hidden ${t.card}`}>
                    {meta.mode === 'Screenshots' && (
                      <div className={`h-28 bg-gradient-to-br ${scene.gradient} p-3 flex items-end`}>
                        <span className="text-[10px] bg-black/50 text-white px-2.5 py-0.5 rounded-full">
                          {scene.label}
                        </span>
                      </div>
                    )}

                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] px-2.5 py-0.5 rounded-full border ${t.subtleCard}`}>
                            {entry.category}
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${accent.soft}`}>
                            {meta.visibility}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry.id)}
                          className={`text-[11px] ${t.muted} hover:text-rose-400`}
                        >
                          Delete
                        </button>
                      </div>

                      {isBlurred ? (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedSpoilers((p) => ({ ...p, [entry.id]: true }))
                          }
                          className={`w-full rounded-2xl border p-4 text-center space-y-1 ${t.subtleCard}`}
                        >
                          <div className="text-xs font-medium">Spoiler shielded</div>
                          <div className={`text-[11px] ${t.muted}`}>
                            Tap to reveal this moment
                          </div>
                        </button>
                      ) : (
                        <div className="space-y-1.5">
                          <h3 className="text-sm font-medium italic">&ldquo;{entry.title}&rdquo;</h3>
                          {entry.note && (
                            <p className={`text-sm whitespace-pre-wrap leading-relaxed ${t.muted}`}>
                              {entry.note}
                            </p>
                          )}
                        </div>
                      )}

                      <div className={`text-[10px] ${t.muted}`}>
                        {new Date(entry.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </div>
                  </article>
                )
              })
            )}
          </section>
        )}

        {/* NOOKS TAB */}
        {activeTab === 'Nooks' && (
          <section className="space-y-4">
            <div className={`rounded-3xl border p-5 space-y-3 ${t.card}`}>
              <h2 className="text-base font-semibold">Private Close Circle</h2>
              <p className={`text-xs ${t.muted}`}>
                Share this link with 1–5 friends who obsess over the same things.
              </p>
              <div className={`rounded-2xl border px-4 py-3 text-xs font-mono ${t.subtleCard}`}>
                niche.space/join/{prefs.inviteCode}
              </div>
              <button
                type="button"
                onClick={handleCopyInvite}
                className={`w-full rounded-2xl py-2.5 text-xs font-semibold ${accent.bg}`}
              >
                {copiedInvite ? 'Copied invite link ✓' : 'Copy invite link'}
              </button>
            </div>
            <div className={`rounded-3xl border p-5 space-y-1.5 ${t.card}`}>
              <div className="text-xs font-medium">Signed in as</div>
              <div className={`text-xs ${t.muted}`}>{userEmail}</div>
            </div>
          </section>
        )}

        {/* VIBE TAB */}
        {activeTab === 'Vibe' && (
          <section className={`rounded-3xl border p-5 space-y-5 ${t.card}`}>
            <div className="space-y-2">
              <h2 className="text-sm font-semibold">Room lighting</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, lighting: 'oat' }))}
                  className={`rounded-2xl border p-3 text-left ${
                    isLight ? `border-2 ${accent.border}` : t.subtleCard
                  }`}
                >
                  <div className="text-xs font-medium">Daylight Oat</div>
                  <div className={`text-[10px] ${t.muted}`}>Calm cafe morning</div>
                </button>
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, lighting: 'charcoal' }))}
                  className={`rounded-2xl border p-3 text-left ${
                    !isLight ? `border-2 ${accent.border}` : t.subtleCard
                  }`}
                >
                  <div className="text-xs font-medium">2 AM Binge</div>
                  <div className={`text-[10px] ${t.muted}`}>Warm charcoal</div>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-semibold">Soft accent tone</h2>
              <div className="grid grid-cols-3 gap-2">
                {(['matcha', 'peach', 'lavender'] as Accent[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, accent: key }))}
                    className={`flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-medium ${
                      prefs.accent === key ? `border-2 ${ACCENT_MAP[key].border}` : t.subtleCard
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: ACCENT_MAP[key].swatch }}
                    />
                    {ACCENT_MAP[key].name}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setStep(1)
                setPrefs((p) => ({ ...p, onboarded: false }))
              }}
              className={`w-full rounded-2xl border py-2.5 text-xs ${t.subtleCard}`}
            >
              Re-open onboarding setup
            </button>
          </section>
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <nav className={`fixed inset-x-0 bottom-0 z-20 border-t backdrop-blur-md ${t.nav}`}>
        <div className="max-w-lg mx-auto px-4 py-2 flex items-center justify-around">
          {(['Shelves', 'Stream'] as NavTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`text-xs py-2 px-3 rounded-xl font-medium transition ${
                activeTab === tab ? accent.text : t.muted
              }`}
            >
              {tab}
            </button>
          ))}

          <button
            type="button"
            onClick={() => openSpamModal()}
            aria-label="Quick-Spam"
            className="w-12 h-12 -mt-6 rounded-2xl shadow-lg flex items-center justify-center text-xl font-bold text-[#141413] transition active:scale-95"
            style={{ backgroundColor: accent.swatch }}
          >
            +
          </button>

          {(['Nooks', 'Vibe'] as NavTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`text-xs py-2 px-3 rounded-xl font-medium transition ${
                activeTab === tab ? accent.text : t.muted
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </nav>

      {/* Quick-Spam Modal */}
      {isSpamOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleDropIntoStream}
            className={`w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 ${t.card}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-semibold">Quick-Spam</h2>
                <p className={`text-xs ${t.muted}`}>
                  dump a screenshot, quote, or messy thought — no filters required
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSpamOpen(false)}
                className={`w-8 h-8 rounded-full border text-sm ${t.subtleCard}`}
              >
                ×
              </button>
            </div>

            <div className={`grid grid-cols-3 gap-1 p-1 rounded-2xl border ${t.subtleCard}`}>
              {(['Screenshots', 'Quote Card', '2 AM Ramble'] as SpamMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSpamMode(mode)}
                  className={`text-[11px] py-2 rounded-xl font-medium transition ${
                    spamMode === mode ? t.card + ' shadow-sm' : t.muted
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className={`text-xs font-medium ${t.muted}`}>Tag to shelf / title</label>
              <select
                value={spamShelfId}
                onChange={(e) => setSpamShelfId(e.target.value)}
                className={`w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none ${t.input}`}
              >
                {prefs.shelves.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className={`text-xs font-medium ${t.muted}`}>Ep / Ch #</label>
              <input
                value={spamEp}
                onChange={(e) => setSpamEp(e.target.value)}
                className={`w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none ${t.input}`}
              />
            </div>

            {spamMode === 'Screenshots' && (
              <div className="space-y-2">
                <label className={`text-xs font-medium ${t.muted}`}>Pick mock scene</label>
                <div className="grid grid-cols-3 gap-2">
                  {MOCK_SCENES.map((scene) => (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => setSpamScene(scene.id)}
                      className={`h-16 rounded-xl bg-gradient-to-br ${scene.gradient} p-2 flex items-end border-2 transition ${
                        spamScene === scene.id ? 'border-white' : 'border-transparent'
                      }`}
                    >
                      <span className="text-[9px] text-white font-medium drop-shadow">
                        {scene.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className={`text-xs font-medium ${t.muted}`}>Favorite dialogue / quote</label>
              <input
                placeholder={`"I genuinely thought the umbrella scene wouldn't wreck me again..."`}
                value={spamQuote}
                onChange={(e) => setSpamQuote(e.target.value)}
                className={`w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none ${t.input}`}
              />
            </div>

            <div className="space-y-1.5">
              <label className={`text-xs font-medium ${t.muted}`}>Unfiltered caption</label>
              <textarea
                rows={3}
                placeholder="scream about this scene, drop a theory, keysmash freely..."
                value={spamCaption}
                onChange={(e) => setSpamCaption(e.target.value)}
                className={`w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none resize-none ${t.input}`}
              />
            </div>

            <div className="space-y-2">
              <label className={`text-xs font-medium ${t.muted}`}>Who can see this?</label>
              <div className="grid grid-cols-3 gap-2">
                {(['Only Me', 'Close Circle', 'Public'] as Visibility[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSpamVisibility(v)}
                    className={`py-2 rounded-2xl border text-xs font-medium transition ${
                      spamVisibility === v ? `${accent.soft} ${accent.border}` : t.subtleCard
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className={`flex items-center justify-between rounded-2xl border p-3 ${t.subtleCard}`}>
              <div>
                <div className="text-xs font-medium">Blur as Spoiler</div>
                <div className={`text-[10px] ${t.muted}`}>
                  Friends behind this episode must tap to reveal
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSpamSpoiler((s) => !s)}
                className={`w-11 h-6 rounded-full p-0.5 transition ${
                  spamSpoiler ? '' : isLight ? 'bg-[#d4cec3]' : 'bg-[#34323d]'
                }`}
                style={spamSpoiler ? { backgroundColor: accent.swatch } : undefined}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    spamSpoiler ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <button
              type="submit"
              disabled={saving}
              className={`w-full rounded-2xl py-3.5 text-sm font-semibold disabled:opacity-50 ${accent.bg}`}
            >
              {saving ? 'Dropping...' : 'Drop into Stream'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
