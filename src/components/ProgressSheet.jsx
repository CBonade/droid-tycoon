import { useEffect } from 'react'
import { CYCLE_IDENTIFIERS, CYCLE_TIEBREAKERS, MAX_CYCLE, MIN_STEP, MAX_STEP, MIN_CURRENT, STEP_COSTS } from '../utils/rarity'
import SuperRebirthButton from './SuperRebirthButton'

const CYCLES = Array.from({ length: MAX_CYCLE }, (_, i) => i + 1)

function Stepper({ label, sub, value, min, max, onChange }) {
  const btn = `w-11 h-11 rounded-lg bg-sw-deep border border-sw-border text-sw-gold font-orbitron text-xl font-bold
               active:scale-90 transition-transform disabled:opacity-30 disabled:cursor-not-allowed`
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-sw-surface border border-sw-border">
      <div className="flex-1 min-w-0">
        <p className="font-orbitron text-[10px] font-bold tracking-[0.14em] text-sw-dim uppercase">{label}</p>
        <p className="font-rajdhani text-[13px] text-sw-dim">{sub}</p>
      </div>
      <button className={btn} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Lower ${label}`}>−</button>
      <span className="w-14 text-center font-orbitron text-[28px] font-black text-sw-gold-lt">{value}</span>
      <button className={btn} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`Raise ${label}`}>+</button>
    </div>
  )
}

// Cycle, current rebirth, target and Super Rebirth: things you change about once per rebirth.
// A bottom sheet on the phone, a centered panel in the wide layout.
export default function ProgressSheet({ open, onClose, cycle, onCycle, current, onCurrent, target, onTarget, onSuperRebirth }) {
  useEffect(() => {
    if (!open) return
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, onClose])

  let startY = null

  return (
    <div className={`fixed inset-0 z-50 ${open ? 'pointer-events-auto' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div onClick={onClose} className={`absolute inset-0 bg-black/70 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Your progress"
        onTouchStart={e => { startY = e.touches[0].clientY }}
        onTouchEnd={e => { if (startY != null && e.changedTouches[0].clientY - startY > 80) onClose() }}
        className={`absolute inset-x-0 bottom-0 mx-auto max-w-lg max-h-[92dvh] overflow-y-auto bg-sw-deep border-t border-sw-border rounded-t-2xl
                    px-4 pt-2.5 flex flex-col gap-3.5 transition-[transform,visibility] duration-300 ease-out
                    wide:bottom-auto wide:top-1/2 wide:max-w-md wide:rounded-2xl wide:border
                    ${open ? 'translate-y-0 wide:-translate-y-1/2' : 'invisible translate-y-full wide:translate-y-[60vh]'}`}
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
      >
        <div className="self-center w-10 h-1 rounded-full bg-sw-border wide:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="font-orbitron text-sm font-bold tracking-[0.14em] text-sw-gold">YOUR PROGRESS</h2>
          <button onClick={onClose} className="font-rajdhani text-[15px] font-bold text-sw-dim px-2 py-1">Close</button>
        </div>

        <div className="flex flex-col gap-2">
          <p className="font-orbitron text-[10px] font-bold tracking-[0.14em] text-sw-dim">CYCLE</p>
          <div className="grid grid-cols-6 gap-1.5">
            {CYCLES.map(c => (
              <button
                key={c}
                onClick={() => onCycle(c)}
                aria-pressed={cycle === c}
                className={`h-12 rounded-lg border font-orbitron text-lg font-black transition-colors
                  ${cycle === c ? 'border-sw-gold bg-sw-gold/20 text-sw-gold-lt' : 'border-sw-border bg-sw-surface text-gray-400'}`}
              >
                {c}
              </button>
            ))}
          </div>
          <p className="font-rajdhani text-sm text-gray-400">
            Rebirth 1 droids: <b className="text-gray-200">{CYCLE_IDENTIFIERS[cycle].join(' · ')}</b>
            {CYCLE_TIEBREAKERS[cycle] && <span className="text-sw-blue"> · {CYCLE_TIEBREAKERS[cycle]}</span>}
          </p>
          <p className="font-rajdhani text-xs text-sw-dim">Cycles 2, 5 and 6 share a Rebirth 1 trio. Check which droid your Rebirth 2 needs.</p>
        </div>

        <div className="flex flex-col gap-2">
          <Stepper label="Rebirth now" sub="Where you are in game" value={current} min={MIN_CURRENT} max={MAX_STEP} onChange={onCurrent} />
          <Stepper label="Target" sub={`${STEP_COSTS[target] ?? '—'} credits at R${target}`} value={target} min={MIN_STEP} max={MAX_STEP} onChange={onTarget} />
        </div>

        <SuperRebirthButton cycle={cycle} current={current} onSuperRebirth={() => { onSuperRebirth(); onClose() }} />

        <button onClick={onClose} className="h-12 rounded-xl bg-sw-gold font-orbitron text-[13px] font-bold tracking-widest text-sw-void active:scale-[0.98] transition-transform">
          DONE
        </button>
      </div>
    </div>
  )
}
