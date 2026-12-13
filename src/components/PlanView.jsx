import { useState } from 'react'
import { RARITY_STYLES, RARITY_LABEL, STEP_COSTS, MAX_STEP } from '../utils/rarity'
import DroidCard from './DroidCard'

const COUNT = { 2: 'two', 3: 'three', 4: 'four' }

function FusionTip({ tip, onOpen }) {
  const names = tip.droids.map(d => `${d.name} (to R${d.lastStep})`)
  return (
    <button onClick={onOpen} className="w-full flex gap-2.5 px-3 py-2.5 rounded-xl text-left bg-teal-500/[0.08] border border-teal-400/35">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
           strokeLinejoin="round" aria-hidden="true" className="flex-shrink-0 mt-0.5 text-teal-400">
        <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" />
        <path d="M9 6h3a4 4 0 0 1 4 4v1" /><path d="M9 18h3a4 4 0 0 0 4-4v-1" /><path d="M16 12h5" />
      </svg>
      <span className="font-rajdhani text-sm leading-snug text-teal-50">
        A <b>{RARITY_LABEL[tip.tier]}</b> {tip.recipe.output} counts as {names.join(' and ')}.
        One droid instead of {COUNT[tip.droids.length] ?? tip.droids.length}.
      </span>
    </button>
  )
}

function Roadmap({ steps }) {
  return (
    <ol className="flex flex-col gap-1.5">
      {steps.map(({ step, droids }) => (
        <li key={step} className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-sw-deep border border-sw-border">
          <span className="w-9 flex-shrink-0 font-orbitron text-xs font-bold text-white">R{step}</span>
          <ul className="flex-1 flex flex-wrap gap-1">
            {droids.map(d => (
              <li key={d.name} title={`${RARITY_LABEL[d.rarity]} ${d.name}`}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-rajdhani font-bold leading-tight ${RARITY_STYLES[d.rarity].badge}`}>
                {d.name}
              </li>
            ))}
          </ul>
          <span className="flex-shrink-0 font-rajdhani text-xs text-sw-dim">{STEP_COSTS[step]}</span>
        </li>
      ))}
    </ol>
  )
}

// The next rebirth's droids, one fusion tip, and every later rebirth up to the target.
export default function PlanView({ loading, error, current, target, next, roadmap, tip, plan, onOpenFusions, onEdit }) {
  const [openId, setOpenId] = useState(null)
  const nextStep = current + 1

  if (error) {
    return <p className="m-4 p-4 rounded-lg border border-sw-red/30 bg-sw-red/10 text-sw-red text-sm font-rajdhani">Failed to load requirements. Check your connection and try again.</p>
  }

  return (
    <div className="flex flex-col gap-3.5 p-4">
      {current >= target ? (
        <div className="p-4 rounded-xl border border-sw-gold/60 bg-sw-surface font-rajdhani text-sm text-gray-200">
          {current >= MAX_STEP ? "You're at the last rebirth. " : "You're at your target. "}
          <button onClick={onEdit} className="text-sw-gold font-bold underline underline-offset-2">
            {current >= MAX_STEP ? 'Super Rebirth' : 'Raise your target'}
          </button>{current >= MAX_STEP ? ' to start the next cycle.' : ' to see what comes next.'}
        </div>
      ) : (
        <>
          <div className="flex items-baseline justify-between">
            <h2 className="font-orbitron text-[13px] font-bold tracking-[0.16em] text-sw-gold">NEXT REBIRTH · R{nextStep}</h2>
            <span className="font-rajdhani text-sm font-semibold text-sw-dim">{STEP_COSTS[nextStep]} credits</span>
          </div>
          <div className="flex flex-col gap-2">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-[72px] rounded-lg bg-sw-surface border border-sw-border animate-pulse" />)
              : next.map(d => (
                <DroidCard key={d.id} droid={d} view="upNext" plan={plan}
                           expanded={openId === d.id} onToggle={() => setOpenId(openId === d.id ? null : d.id)} />
              ))}
          </div>
        </>
      )}

      {tip && <FusionTip tip={tip} onOpen={onOpenFusions} />}

      {roadmap.length > 0 && (
        <>
          <div className="flex items-baseline justify-between mt-1">
            <h2 className="font-orbitron text-xs font-bold tracking-[0.16em] text-sw-dim">ROADMAP TO R{target}</h2>
            <span className="font-rajdhani text-[13px] text-sw-dim">{roadmap.length} more · {STEP_COSTS[target]} at R{target}</span>
          </div>
          <Roadmap steps={roadmap} />
        </>
      )}
    </div>
  )
}
