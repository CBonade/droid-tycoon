import SortSearchBar from './SortSearchBar'
import DroidList from './DroidList'

// Still Needed / Ready to Sell. Droids an owned fusion fully covers leave Still Needed:
// they're listed in their own group at the top of it, and under Ready to Sell.
export default function DroidsView({ view, onView, sort, onSort, search, onSearch, needed, covered, sell, loading, error, plan, onOpenFusions }) {
  const tabs = [
    { id: 'needed', label: 'Still needed', count: needed.length },
    { id: 'sell', label: 'Ready to sell', count: sell.length },
  ]

  return (
    <div className="flex flex-col">
      <div className="sticky top-0 z-20 bg-sw-void pt-3.5">
        <div className="mx-4 mb-3 grid grid-cols-2 gap-1 p-1 rounded-xl bg-sw-deep border border-sw-border">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => onView(t.id)}
              aria-pressed={view === t.id}
              className={`h-10 rounded-lg font-orbitron text-[11px] font-bold tracking-wider uppercase transition-colors
                ${view === t.id ? 'bg-sw-gold/20 text-sw-gold-lt' : 'text-sw-dim'}`}
            >
              {t.label} · {loading ? '–' : t.count}
            </button>
          ))}
        </div>
        <SortSearchBar sort={sort} onSort={onSort} search={search} onSearch={onSearch} view={view} />
      </div>

      {view === 'needed' && covered.length > 0 && !loading && (
        <section className="mx-4 mb-3 rounded-xl border border-teal-400/40 bg-teal-500/[0.07] overflow-hidden" aria-label="Covered by your fusions">
          <div className="flex items-center justify-between px-3 py-2.5">
            <h2 className="font-orbitron text-[11px] font-bold tracking-wider text-teal-400">COVERED BY YOUR FUSIONS · {covered.length}</h2>
            <button onClick={onOpenFusions} className="font-rajdhani text-[13px] font-bold text-teal-300">Manage</button>
          </div>
          <ul>
            {covered.map(d => (
              <li key={d.id} className="flex items-center gap-3 px-3 py-2 border-t border-teal-400/20">
                <span className="flex-1 min-w-0">
                  <span className="block font-rajdhani font-semibold text-sm text-white">{d.name}</span>
                  <span className="block font-rajdhani text-[13px] text-teal-300">
                    {d.coveredBy.by} counts for it through R{d.lastStep}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="px-3 py-2 border-t border-teal-400/20 font-rajdhani text-[13px] text-teal-100/80">
            Safe to sell while you keep those fusions. They're under Ready to sell too.
          </p>
        </section>
      )}

      <div className="pb-6">
        <DroidList
          key={view}
          droids={view === 'needed' ? needed : sell}
          loading={loading}
          error={error}
          view={view}
          plan={plan}
          countLabel={view === 'needed' ? 'still needed' : 'ready to sell'}
          emptyText={view === 'needed'
            ? 'No droids left to get. Everything up to your target is past its sell point or covered.'
            : 'Nothing to sell yet. No droids have passed their sell point.'}
        />
      </div>
    </div>
  )
}
