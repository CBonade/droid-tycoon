// App chrome: the progress status bar (phone), the bottom tab bar (phone) and the side rail (wide).
// The Plan tab only exists on the phone; in the wide layout Plan is always the left pane.

const ICON = {
  plan: <><circle cx="6" cy="19" r="2" /><circle cx="18" cy="5" r="2" /><path d="M8 19h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7" /></>,
  droids: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  fusions: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M9 6h3a4 4 0 0 1 4 4v1" /><path d="M9 18h3a4 4 0 0 0 4-4v-1" /><path d="M16 12h5" /></>,
  reference: <><path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M8 7h7M8 11h5" /></>,
}

export const TABS = [
  { id: 'plan', label: 'Plan' },
  { id: 'droids', label: 'Droids' },
  { id: 'fusions', label: 'Fusions' },
  { id: 'reference', label: 'Reference' },
]

function Icon({ id }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[id]}</svg>
  )
}

function Stat({ label, value, gold }) {
  return (
    <div className="flex-1 flex flex-col">
      <span className="font-orbitron text-[10px] font-bold tracking-[0.14em] text-sw-dim">{label}</span>
      <span className={`font-orbitron text-[22px] font-black leading-tight ${gold ? 'text-sw-gold' : 'text-white'}`}>{value}</span>
    </div>
  )
}

export function StatusBar({ cycle, current, target, onEdit }) {
  return (
    <header className="flex-shrink-0 bg-sw-deep border-b border-sw-border wide:hidden" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <button
        onClick={onEdit}
        aria-label={`Cycle ${cycle}, Rebirth ${current}, Target ${target}. Edit progress`}
        className="w-full max-w-lg mx-auto flex items-center gap-1 px-4 pt-3 pb-2.5 text-left"
      >
        <Stat label="CYCLE" value={cycle} gold />
        <Stat label="REBIRTH" value={current} />
        <Stat label="TARGET" value={target} />
        <span className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-sw-gold font-orbitron text-[10px] font-bold tracking-wider text-sw-gold">
          EDIT
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </span>
      </button>
    </header>
  )
}

export function TabBar({ tab, onTab }) {
  return (
    <nav aria-label="Main" className="flex-shrink-0 bg-sw-deep border-t border-sw-border wide:hidden"
         style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="max-w-lg mx-auto grid grid-cols-4 px-2 pt-1.5 pb-1">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => onTab(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
            className={`flex flex-col items-center gap-1 py-1.5 font-orbitron text-[10px] font-bold tracking-wider uppercase
              ${tab === t.id ? 'text-sw-gold' : 'text-sw-dim'}`}
          >
            <Icon id={t.id} />
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  )
}

export function SideRail({ tab, onTab, cycle, current, target, onEdit }) {
  return (
    <nav aria-label="Main" className="hidden wide:flex flex-col gap-1.5 w-[84px] flex-shrink-0 px-2 py-3 bg-sw-deep border-r border-sw-border overflow-y-auto"
         style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
      <button
        onClick={onEdit}
        aria-label={`Cycle ${cycle}, Rebirth ${current}, Target ${target}. Edit progress`}
        className="flex flex-col items-center py-2 mb-2 rounded-xl border border-sw-gold"
      >
        <span className="font-orbitron text-[9px] font-bold tracking-wider text-sw-dim">CYCLE</span>
        <span className="font-orbitron text-lg font-black text-sw-gold leading-tight">{cycle}</span>
        <span className="font-orbitron text-[9px] font-bold tracking-wider text-sw-dim">REBIRTH</span>
        <span className="font-orbitron text-lg font-black text-white leading-tight">{current}</span>
        <span className="font-orbitron text-[11px] font-bold text-sw-dim">→ {target}</span>
      </button>
      {TABS.filter(t => t.id !== 'plan').map(t => (
        <button
          key={t.id}
          onClick={() => onTab(t.id)}
          aria-current={tab === t.id ? 'page' : undefined}
          className={`flex flex-col items-center gap-1 py-2.5 rounded-xl font-orbitron text-[9px] font-bold tracking-wide uppercase
            ${tab === t.id ? 'bg-sw-gold/15 text-sw-gold' : 'text-sw-dim'}`}
        >
          <Icon id={t.id} />
          {t.label}
        </button>
      ))}
    </nav>
  )
}
