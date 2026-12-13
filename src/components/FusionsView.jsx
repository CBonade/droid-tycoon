import { useState } from 'react'
import { RARITY_ORDER, RARITY_LABEL, RARITY_STYLES } from '../utils/rarity'
import { FUSION_RECIPES, recipeFor, fusionPortrait } from '../data/fusions'
import FusionRecipes, { ProtocolChip } from './FusionRecipes'

const CLASS_COLOR = {
  Common: 'text-gray-400', Rare: 'text-blue-400', Epic: 'text-purple-400', Legendary: 'text-amber-400', Mythic: 'text-rose-400',
}
const rank = t => RARITY_ORDER.indexOf(t)

function Portrait({ name, size = 'w-11 h-11' }) {
  return (
    <div className={`relative ${size} flex-shrink-0 rounded-lg overflow-hidden flex items-center justify-center bg-teal-950/40 border border-teal-400/60
                     font-orbitron text-[9px] font-bold text-sw-dim`}>
      {name.replace(/[^A-Z0-9]/gi, '').slice(0, 3)}
      <img src={fusionPortrait(name)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-contain"
           onError={e => { e.currentTarget.style.display = 'none' }} />
    </div>
  )
}

function TierSelect({ value, onChange, label }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      aria-label={label}
      className="h-9 px-2 rounded-lg bg-sw-deep border border-sw-border font-rajdhani text-sm font-semibold text-white focus:outline-none focus:border-sw-gold"
    >
      {RARITY_ORDER.map(t => <option key={t} value={t}>{RARITY_LABEL[t]}</option>)}
    </select>
  )
}

// What an owned fusion does for the plan: each droid it counts as, and whether its tier is enough
function CoverChip({ name, tier, summary, current, self }) {
  const d = summary.get(name)
  if (!d || d.lastStep <= current) {
    return <span className="px-2 py-0.5 rounded-full border border-sw-border font-rajdhani text-xs font-semibold text-sw-dim">{name} · not needed</span>
  }
  if (rank(tier) >= rank(d.tierAhead)) {
    return <span className="px-2 py-0.5 rounded-full border border-teal-400/50 bg-teal-400/10 font-rajdhani text-xs font-bold text-teal-300">{name} · {self ? 'keep' : 'covers'} to R{d.lastStep}</span>
  }
  return <span className="px-2 py-0.5 rounded-full border border-amber-400/50 font-rajdhani text-xs font-bold text-amber-300">{name} · needs {RARITY_LABEL[d.tierAhead]}</span>
}

function OwnedCard({ output, tier, summary, current, onTier, onRemove }) {
  const recipe = recipeFor(output)
  const names = [...new Set([output, ...recipe.inputs])]
  return (
    <li className="flex flex-col gap-2 p-3 rounded-xl bg-sw-surface border border-sw-border">
      <div className="flex items-center gap-3">
        <Portrait name={output} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
          <p className="font-orbitron text-[13px] font-bold text-teal-300">{output}</p>
          {recipe.protocol && <ProtocolChip />}
        </div>
          <p className={`font-rajdhani text-[13px] ${CLASS_COLOR[recipe.cls]}`}>{recipe.cls}</p>
        </div>
        <TierSelect value={tier} onChange={onTier} label={`${output} tier`} />
        <button onClick={onRemove} aria-label={`Remove ${output}`} className="w-9 h-9 flex items-center justify-center rounded-lg text-sw-dim border border-sw-border">✕</button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {names.map(n => <CoverChip key={n} name={n} tier={tier} summary={summary} current={current} self={n === output} />)}
      </div>
    </li>
  )
}

function AddFusion({ owned, onAdd }) {
  const options = FUSION_RECIPES.map(r => r.output).filter(o => !owned[o]).sort()
  const [output, setOutput] = useState('')
  const [tier, setTier] = useState('base')
  const pick = output && options.includes(output) ? output : options[0]
  if (!options.length) return null
  return (
    <div className="flex items-center gap-2 p-2.5 rounded-xl border border-dashed border-sw-border">
      <select
        value={pick}
        onChange={e => setOutput(e.target.value)}
        aria-label="Fusion droid you own"
        className="flex-1 min-w-0 h-9 px-2 rounded-lg bg-sw-deep border border-sw-border font-rajdhani text-sm font-semibold text-white focus:outline-none focus:border-sw-gold"
      >
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <TierSelect value={tier} onChange={setTier} label="Its tier" />
      <button onClick={() => { onAdd(pick, tier); setOutput('') }}
              className="h-9 px-3 rounded-lg border border-sw-gold font-orbitron text-[10px] font-bold tracking-wider text-sw-gold">
        ADD
      </button>
    </div>
  )
}

// Fusion droids you own (saved on this device), recipes worth fusing for the plan, and every recipe.
export default function FusionsView({ owned, onOwned, summary, current, suggestions, loading }) {
  const list = Object.entries(owned).sort(([a], [b]) => a.localeCompare(b))
  const setTier = (o, t) => onOwned({ ...owned, [o]: t })
  const remove = o => { const next = { ...owned }; delete next[o]; onOwned(next) }

  return (
    <div className="flex flex-col gap-3 p-4">
      <h2 className="font-orbitron text-xs font-bold tracking-[0.14em] text-sw-gold">MY FUSIONS · {list.length}</h2>
      <p className="-mt-1.5 font-rajdhani text-[13px] leading-snug text-sw-dim">
        A fusion droid counts as each droid in its recipe at its own tier. Droids your fusions fully cover move to Ready to sell.
      </p>
      {list.length > 0 && (
        <ul className="flex flex-col gap-2">
          {list.map(([o, t]) => (
            <OwnedCard key={o} output={o} tier={t} summary={summary} current={current}
                       onTier={t2 => setTier(o, t2)} onRemove={() => remove(o)} />
          ))}
        </ul>
      )}
      <AddFusion owned={owned} onAdd={(o, t) => onOwned({ ...owned, [o]: t })} />

      {!loading && suggestions.length > 0 && (
        <>
          <h2 className="mt-2 font-orbitron text-[11px] font-bold tracking-[0.14em] text-sw-dim">WORTH FUSING FOR THIS PLAN</h2>
          <ul className="flex flex-col gap-2">
            {suggestions.map(s => (
              <li key={s.recipe.output} className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-dashed border-teal-400/50">
                <Portrait name={s.recipe.output} size="w-10 h-10" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-orbitron text-xs font-bold text-white">{s.recipe.output}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-orbitron ${RARITY_STYLES[s.tier].badge}`}>{RARITY_LABEL[s.tier]}</span>
                    {s.recipe.protocol && <ProtocolChip />}
                  </div>
                  <p className="mt-0.5 font-rajdhani text-[13px] leading-snug text-teal-100">
                    Covers {s.droids.map(d => `${d.name} (to R${d.lastStep})`).join(' and ')}. Saves {s.droids.length - 1} slot{s.droids.length > 2 ? 's' : ''}.
                  </p>
                </div>
                {!owned[s.recipe.output] && (
                  <button onClick={() => onOwned({ ...owned, [s.recipe.output]: s.tier })}
                          className="flex-shrink-0 px-2.5 py-1.5 rounded-lg border border-teal-400/60 font-rajdhani text-xs font-bold text-teal-300">
                    I have one
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="mt-2 font-orbitron text-[11px] font-bold tracking-[0.14em] text-sw-dim">ALL RECIPES</h2>
      <FusionRecipes />
    </div>
  )
}
