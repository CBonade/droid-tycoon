import { useState, useEffect, useMemo, useCallback } from 'react'
import { supabase } from './lib/supabase'
import { RARITY_ORDER, DEFAULT_TARGET, MIN_STEP, MAX_STEP, MAX_CYCLE, MIN_CURRENT, DEFAULT_CURRENT } from './utils/rarity'
import CyclePicker from './components/CyclePicker'
import TargetStepper from './components/TargetStepper'
import CurrentStepper from './components/CurrentStepper'
import ViewToggle from './components/ViewToggle'
import DroidList from './components/DroidList'
import SortSearchBar from './components/SortSearchBar'
import ReferenceDrawer from './components/ReferenceDrawer'
import SuperRebirthButton from './components/SuperRebirthButton'
import Roadmap from './components/Roadmap'

function readParam(key, fallback, min, max) {
  const url = new URLSearchParams(window.location.search)
  const urlVal = parseInt(url.get(key))
  if (!isNaN(urlVal) && urlVal >= min && urlVal <= max) return urlVal
  const stored = parseInt(localStorage.getItem(`dt_${key}`))
  if (!isNaN(stored) && stored >= min && stored <= max) return stored
  return fallback
}

function writeState(cycle, target, current) {
  localStorage.setItem('dt_cycle', cycle)
  localStorage.setItem('dt_target', target)
  localStorage.setItem('dt_current', current)
  const url = new URL(window.location)
  url.searchParams.set('cycle', cycle)
  url.searchParams.set('target', target)
  url.searchParams.set('current', current)
  window.history.replaceState({}, '', url)
}

function computeDroidList(allRequirements, target, sort, search) {
  const byDroid = new Map()

  for (const req of allRequirements) {
    if (req.step > target) continue
    const { id, name, image_url: imageUrl } = req.droid
    const rarityRank = RARITY_ORDER.indexOf(req.rarity)

    if (!byDroid.has(id)) {
      byDroid.set(id, { id, name, imageUrl, firstStep: req.step, lastStep: req.step, maxRarityRank: rarityRank })
    } else {
      const entry = byDroid.get(id)
      if (req.step > entry.lastStep) entry.lastStep = req.step
      if (rarityRank > entry.maxRarityRank) entry.maxRarityRank = rarityRank
    }
  }

  let list = [...byDroid.values()].map(d => ({ ...d, maxRarity: RARITY_ORDER[d.maxRarityRank] }))

  if (search.trim()) {
    const q = search.trim().toLowerCase()
    list = list.filter(d => d.name.toLowerCase().includes(q))
  }

  list.sort((a, b) => {
    switch (sort) {
      case 'rarity':     return a.maxRarityRank !== b.maxRarityRank ? b.maxRarityRank - a.maxRarityRank : a.name.localeCompare(b.name)
      case 'name':       return a.name.localeCompare(b.name)
      case 'recentSell': return a.lastStep !== b.lastStep ? b.lastStep - a.lastStep : a.name.localeCompare(b.name)
      default:           return a.firstStep !== b.firstStep ? a.firstStep - b.firstStep : a.name.localeCompare(b.name)
    }
  })

  return list
}

// Each droid's status at current progress, for fusion recipe inputs (independent of search/sort).
function computePlan(allRequirements, target, current, droidImages) {
  const lastStep = new Map()
  const tierAhead = new Map() // highest tier still required after current progress
  for (const req of allRequirements) {
    if (req.step > target) continue
    const name = req.droid.name
    lastStep.set(name, Math.max(lastStep.get(name) ?? 0, req.step))
    if (req.step > current) tierAhead.set(name, Math.max(tierAhead.get(name) ?? 0, RARITY_ORDER.indexOf(req.rarity)))
  }
  return {
    statusOf(name) {
      const until = lastStep.get(name)
      if (until == null) return { kind: 'none' }
      return until > current ? { kind: 'needed', until, tier: RARITY_ORDER[tierAhead.get(name)] } : { kind: 'sellable' }
    },
    imageOf: name => droidImages.get(name) ?? null,
  }
}

function computeUpNext(allRequirements, current) {
  const nextStep = current + 1
  return allRequirements
    .filter(req => req.step === nextStep)
    .map(req => ({ id: req.droid.id, name: req.droid.name, imageUrl: req.droid.image_url, rarity: req.rarity, step: nextStep }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export default function App() {
  const [cycle, setCycleRaw]     = useState(() => readParam('cycle', 1, 1, MAX_CYCLE))
  const [target, setTargetRaw]   = useState(() => readParam('target', DEFAULT_TARGET, MIN_STEP, MAX_STEP))
  const [current, setCurrentRaw] = useState(() => readParam('current', DEFAULT_CURRENT, MIN_CURRENT, MAX_STEP))
  const [requirements, setRequirements] = useState([])
  const [loading, setLoading]  = useState(true)
  const [error, setError]      = useState(null)
  const [sort, setSort]        = useState('firstStep')
  const [search, setSearch]    = useState('')
  const [refOpen, setRefOpen]  = useState(false)
  const [view, setView]        = useState('needed')
  const [droidImages, setDroidImages] = useState(() => new Map())

  const setCycle = useCallback((c) => {
    setCycleRaw(c)
    writeState(c, target, current)
  }, [target, current])

  const setTarget = useCallback((t) => {
    setTargetRaw(t)
    writeState(cycle, t, current)
  }, [cycle, current])

  const setCurrent = useCallback((cur) => {
    setCurrentRaw(cur)
    writeState(cycle, target, cur)
  }, [cycle, target])

  const superRebirth = useCallback(() => {
    const next = (cycle % MAX_CYCLE) + 1
    setCycleRaw(next)
    setCurrentRaw(0)
    writeState(next, target, 0)
  }, [cycle, target])

  const changeView = useCallback((v) => {
    setView(v)
    if (v === 'sell' && view !== 'sell') setSort('recentSell')
    else if (v !== 'sell' && sort === 'recentSell') setSort('firstStep')
  }, [view, sort])

  useEffect(() => { writeState(cycle, target, current) }, [])

  // Every droid's portrait, so fusion recipes can show inputs outside the current cycle
  useEffect(() => {
    supabase
      .from('droid_tycoon_droids')
      .select('name, image_url')
      .then(({ data }) => setDroidImages(new Map((data ?? []).map(d => [d.name, d.image_url]))))
  }, [])

  useEffect(() => {
    // A slow reply for a previously selected cycle must not overwrite this one
    let stale = false
    setLoading(true)
    setError(null)
    setRequirements([])
    supabase
      .from('droid_tycoon_requirements')
      .select('step, rarity, droid:droid_id(id, name, image_url)')
      .eq('cycle', cycle)
      .order('step', { ascending: true })
      .then(({ data, error: err }) => {
        if (stale) return
        if (err) { setError(err); setLoading(false); return }
        setRequirements(data ?? [])
        setLoading(false)
      })
    return () => { stale = true }
  }, [cycle])

  const allDroids = useMemo(
    () => computeDroidList(requirements, target, sort, search),
    [requirements, target, sort, search]
  )

  const neededDroids = useMemo(() => allDroids.filter(d => d.lastStep > current), [allDroids, current])
  const sellDroids   = useMemo(
    () => allDroids.filter(d => d.lastStep <= current).map(d => ({ ...d, isNew: d.lastStep === current })),
    [allDroids, current]
  )
  const upNextDroids = useMemo(() => computeUpNext(requirements, current), [requirements, current])
  const plan = useMemo(
    () => computePlan(requirements, target, current, droidImages),
    [requirements, target, current, droidImages]
  )

  const droids = view === 'needed' ? neededDroids : view === 'upNext' ? upNextDroids : sellDroids

  return (
    <div className="min-h-screen bg-sw-void flex flex-col wide:h-[100dvh] wide:overflow-hidden"
         style={{ paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' }}>

      {/* Header */}
      <header className="scanline-header border-b border-sw-border" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="max-w-lg wide:max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <div className="flex items-baseline gap-3">
              <h1 className="font-orbitron text-xl font-black text-sw-gold text-shadow-gold tracking-wider">
                DROID TYCOON
              </h1>
              <span className="font-rajdhani text-xs text-sw-dim uppercase tracking-widest">
                Rebirth Planner
              </span>
            </div>
            <p className="font-rajdhani text-[11px] text-sw-muted mt-0.5">Star Wars · Fortnite</p>
          </div>

          {/* Reference button */}
          <button
            onClick={() => setRefOpen(true)}
            className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-lg border border-sw-border bg-sw-surface active:scale-95 transition-transform"
          >
            <span className="text-[18px] leading-none">📋</span>
            <span className="font-orbitron text-[9px] text-sw-dim tracking-wider">REF</span>
          </button>
        </div>
      </header>

      {/* Phone: one column. Wide (unfolded): controls + roadmap on the left, droids on the right, each scrolling on its own */}
      <div className="flex-1 flex flex-col wide:grid wide:grid-cols-[minmax(240px,2fr)_minmax(0,3fr)] wide:min-h-0 wide:max-w-5xl wide:mx-auto wide:w-full">

        {/* Controls */}
        <aside className="max-w-lg mx-auto w-full wide:max-w-none wide:overflow-y-auto wide:border-r wide:border-sw-border/50">
          <div className="pt-4">
            <CyclePicker cycle={cycle} onChange={setCycle} />
          </div>

          <div className="border-t border-sw-border/50 pt-4">
            <TargetStepper target={target} onChange={setTarget} />
          </div>

          <div className="border-t border-sw-border/50 pt-4">
            <CurrentStepper current={current} onChange={setCurrent} />
          </div>

          <SuperRebirthButton cycle={cycle} current={current} onSuperRebirth={superRebirth} />

          <div className="hidden wide:block">
            <Roadmap requirements={requirements} loading={loading} current={current} target={target} />
          </div>
        </aside>

        <main className="flex-1 flex flex-col wide:min-h-0 wide:overflow-y-auto">
          <div className="max-w-lg mx-auto w-full wide:sticky wide:top-0 wide:z-10 wide:bg-sw-void wide:pt-4">
            <div className="flex items-center gap-3 px-4 pb-3">
              <div className="flex-1 h-px bg-sw-border" />
              <span className="text-[10px] font-orbitron text-sw-muted tracking-widest uppercase">Droids</span>
              <div className="flex-1 h-px bg-sw-border" />
            </div>

            <ViewToggle
              view={view}
              onChange={changeView}
              neededCount={neededDroids.length}
              upNextCount={upNextDroids.length}
              sellCount={sellDroids.length}
            />

            {view !== 'upNext' && (
              <SortSearchBar sort={sort} onSort={setSort} search={search} onSearch={setSearch} view={view} />
            )}
          </div>

          {/* Droid list */}
          <div className="flex-1 pb-8">
            <div className="max-w-lg mx-auto w-full">
              <DroidList
                key={view}
                droids={droids}
                loading={loading}
                error={error}
                view={view}
                plan={plan}
                countLabel={view === 'needed' ? 'still needed' : view === 'upNext' ? 'needed for next rebirth' : 'ready to sell'}
                emptyText={
                  view === 'needed'
                    ? 'No droids left to get — everything up to your target is already past its sell point.'
                    : view === 'upNext'
                      ? 'Nothing queued — no requirements found for your next rebirth.'
                      : 'Nothing to sell yet — no droids have passed their sell point.'
                }
              />
            </div>
          </div>
        </main>
      </div>

      <ReferenceDrawer open={refOpen} onClose={() => setRefOpen(false)} />
    </div>
  )
}
