import { useState, useEffect, useMemo, useCallback } from 'react'
import { supabase } from './lib/supabase'
import { DEFAULT_TARGET, MIN_STEP, MAX_STEP, MAX_CYCLE, MIN_CURRENT, DEFAULT_CURRENT, RARITY_ORDER } from './utils/rarity'
import { FUSION_RECIPES } from './data/fusions'
import { summarizeDroids, computeCoverage, fusionSuggestions, makePlan, sortDroids, rebirthDroids, roadmapSteps } from './utils/plan'
import { StatusBar, TabBar, SideRail, TABS } from './components/Chrome'
import { useWide } from './utils/layout'
import ProgressSheet from './components/ProgressSheet'
import PlanView from './components/PlanView'
import DroidsView from './components/DroidsView'
import FusionsView from './components/FusionsView'
import Reference from './components/Reference'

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

// Fusion droids you own: { [output]: tier }, saved on this device only (not in the shareable URL)
function readOwned() {
  try {
    const raw = JSON.parse(localStorage.getItem('dt_fusions') ?? '{}')
    return Object.fromEntries(Object.entries(raw).filter(([o, t]) => FUSION_RECIPES.some(r => r.output === o) && RARITY_ORDER.includes(t)))
  } catch {
    return {}
  }
}

function readTab() {
  const t = localStorage.getItem('dt_tab')
  return TABS.some(x => x.id === t) ? t : 'plan'
}

export default function App() {
  const [cycle, setCycleRaw]     = useState(() => readParam('cycle', 1, 1, MAX_CYCLE))
  const [target, setTargetRaw]   = useState(() => readParam('target', DEFAULT_TARGET, MIN_STEP, MAX_STEP))
  const [current, setCurrentRaw] = useState(() => readParam('current', DEFAULT_CURRENT, MIN_CURRENT, MAX_STEP))
  const [owned, setOwnedRaw]     = useState(readOwned)
  const [tab, setTabRaw]         = useState(readTab)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [requirements, setRequirements] = useState([])
  const [loading, setLoading]  = useState(true)
  const [error, setError]      = useState(null)
  const [sort, setSort]        = useState('firstStep')
  const [search, setSearch]    = useState('')
  const [view, setView]        = useState('needed')
  const [droidImages, setDroidImages] = useState(() => new Map())
  const wide = useWide()

  const setCycle   = useCallback(c => { setCycleRaw(c); writeState(c, target, current) }, [target, current])
  const setTarget  = useCallback(t => { setTargetRaw(t); writeState(cycle, t, current) }, [cycle, current])
  const setCurrent = useCallback(cur => { setCurrentRaw(cur); writeState(cycle, target, cur) }, [cycle, target])
  const setOwned   = useCallback(o => { setOwnedRaw(o); localStorage.setItem('dt_fusions', JSON.stringify(o)) }, [])
  const setTab     = useCallback(t => { setTabRaw(t); localStorage.setItem('dt_tab', t) }, [])
  const closeSheet = useCallback(() => setSheetOpen(false), [])

  // A Super Rebirth starts the next cycle at Rebirth 0 with a fresh base, so owned fusions are cleared
  const superRebirth = useCallback(() => {
    const next = (cycle % MAX_CYCLE) + 1
    setCycleRaw(next)
    setCurrentRaw(0)
    writeState(next, target, 0)
    setOwned({})
  }, [cycle, target, setOwned])

  const changeView = useCallback(v => {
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

  const summary     = useMemo(() => summarizeDroids(requirements, target, current), [requirements, target, current])
  const covered     = useMemo(() => computeCoverage(summary, current, owned), [summary, current, owned])
  const suggestions = useMemo(() => fusionSuggestions(summary, current, owned, covered), [summary, current, owned, covered])
  const plan        = useMemo(() => makePlan(summary, current, droidImages), [summary, current, droidImages])
  const next        = useMemo(() => rebirthDroids(requirements, current + 1, summary, covered, owned), [requirements, current, summary, covered, owned])
  const roadmap     = useMemo(() => roadmapSteps(requirements, current + 1, target), [requirements, current, target])

  const lists = useMemo(() => {
    const q = search.trim().toLowerCase()
    const all = [...summary.values()]
      .filter(d => !q || d.name.toLowerCase().includes(q))
      .map(d => ({ ...d, coveredBy: covered.get(d.name) ?? null, ownedTier: owned[d.name] ?? null }))
    const needed = all.filter(d => d.lastStep > current && !d.coveredBy)
    const coveredList = all.filter(d => d.lastStep > current && d.coveredBy)
    const sell = all.filter(d => d.lastStep <= current || d.coveredBy).map(d => ({ ...d, isNew: d.lastStep === current }))
    return {
      needed: sortDroids(needed, sort),
      covered: sortDroids(coveredList, 'firstStep'),
      sell: sortDroids(sell, sort),
    }
  }, [summary, covered, owned, current, search, sort])

  // The tip on the Plan screen favours a fusion that helps with the next rebirth
  const tip = suggestions.find(s => s.droids.some(d => next.some(n => n.name === d.name))) ?? suggestions[0] ?? null

  const openFusions = useCallback(() => setTab('fusions'), [setTab])
  const openSheet = useCallback(() => setSheetOpen(true), [])

  const planView = (
    <PlanView loading={loading} error={error} current={current} target={target} next={next} roadmap={roadmap}
              tip={tip} plan={plan} onOpenFusions={openFusions} onEdit={openSheet} />
  )
  const droidsView = (
    <DroidsView view={view} onView={changeView} sort={sort} onSort={setSort} search={search} onSearch={setSearch}
                needed={lists.needed} covered={lists.covered} sell={lists.sell} loading={loading} error={error}
                plan={plan} onOpenFusions={openFusions} />
  )
  const pane = id => id === 'fusions'
    ? <FusionsView owned={owned} onOwned={setOwned} summary={summary} current={current} suggestions={suggestions} loading={loading} />
    : id === 'reference' ? <Reference /> : droidsView

  // In the wide layout Plan is always the left pane, so the right pane shows Droids for the Plan tab
  const rightTab = tab === 'plan' ? 'droids' : tab

  return (
    <div className="h-[100dvh] bg-sw-void flex flex-col wide:flex-row overflow-hidden"
         style={{ paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' }}>
      <StatusBar cycle={cycle} current={current} target={target} onEdit={openSheet} />
      <SideRail tab={rightTab} onTab={setTab} cycle={cycle} current={current} target={target} onEdit={openSheet} />

      {wide ? (
        <>
          {/* Wide: Plan on the left, the rail's tab on the right, each scrolling on its own */}
          <section aria-label="Plan" className="w-[min(420px,42%)] flex-shrink-0 overflow-y-auto border-r border-sw-border"
                   style={{ paddingTop: 'env(safe-area-inset-top)' }}>
            {planView}
          </section>
          <main key={rightTab} className="flex-1 min-w-0 overflow-y-auto" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
            <div className="max-w-2xl">{pane(rightTab)}</div>
          </main>
        </>
      ) : (
        /* Phone: the selected tab scrolls between the status bar and the tab bar */
        <main key={tab} className="flex-1 min-h-0 overflow-y-auto">
          <div className="max-w-lg mx-auto">{tab === 'plan' ? planView : pane(tab)}</div>
        </main>
      )}

      <TabBar tab={tab} onTab={setTab} />

      <ProgressSheet open={sheetOpen} onClose={closeSheet} cycle={cycle} onCycle={setCycle} current={current} onCurrent={setCurrent}
                     target={target} onTarget={setTarget} onSuperRebirth={superRebirth} />
    </div>
  )
}
