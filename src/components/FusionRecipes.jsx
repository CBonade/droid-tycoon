import { useMemo, useState } from 'react'
import { FUSION_RECIPES, FUSION_CLASSES, fusionPortrait } from '../data/fusions'

const CLASS_COLOR = {
  Common:    'text-gray-400',
  Rare:      'text-blue-400',
  Epic:      'text-purple-400',
  Legendary: 'text-amber-400',
  Mythic:    'text-rose-400',
}

const SORTS = [
  { value: 'class', label: 'CLASS' },
  { value: 'name',  label: 'NAME' },
]

function initials(name) {
  return name.replace(/[^A-Z0-9]/gi, '').slice(0, 3).toUpperCase()
}

// A fusion droid that is also a protocol droid (bay bonuses — see Reference)
export function ProtocolChip() {
  return (
    <span className="px-1.5 py-0.5 rounded text-[8px] font-orbitron tracking-wider bg-indigo-400/15 border border-indigo-400/50 text-indigo-300">
      PROTOCOL
    </span>
  )
}

function Tile({ name, size = 'w-9 h-9', ring = 'border-sw-border' }) {
  return (
    <div className={`relative ${size} flex-shrink-0 rounded-md overflow-hidden flex items-center justify-center
                     font-orbitron text-[8px] font-bold bg-sw-void text-sw-dim border ${ring}`}>
      {initials(name)}
      <img src={fusionPortrait(name)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-contain"
           onError={e => { e.currentTarget.style.display = 'none' }} />
    </div>
  )
}

// Repeated inputs collapse to "2× NAME"
function groupInputs(inputs) {
  const counts = new Map()
  for (const n of inputs) counts.set(n, (counts.get(n) ?? 0) + 1)
  return [...counts]
}

// Every exclusive fusion recipe in one list. Search matches the output or any input,
// so "KX" finds both what KX makes and where it goes.
export default function FusionRecipes() {
  const [query, setQuery] = useState('')
  const [cls, setCls] = useState('All')
  const [sort, setSort] = useState('class')

  const list = useMemo(() => {
    const q = query.trim().toUpperCase()
    return FUSION_RECIPES
      .filter(r => cls === 'All' || r.cls === cls)
      .filter(r => !q || r.output.includes(q) || r.inputs.some(i => i.includes(q)))
      .sort((a, b) => sort === 'class'
        ? FUSION_CLASSES.indexOf(a.cls) - FUSION_CLASSES.indexOf(b.cls) || a.output.localeCompare(b.output)
        : a.output.localeCompare(b.output))
  }, [query, cls, sort])

  const q = query.trim().toUpperCase()

  return (
    <>
      <p className="text-[11px] text-sw-dim font-rajdhani mb-2 leading-snug">
        Three droids in, one fusion droid out at the lowest input tier. A fusion droid also counts toward
        rebirth requirements for each of its inputs at its tier.
      </p>

      <input
        type="search"
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder="Search output or input droid…"
        className="w-full h-9 mb-2 px-3 rounded-md bg-sw-surface border border-sw-border text-sm text-white font-rajdhani
                   placeholder:text-sw-muted focus:outline-none focus:border-sw-gold"
      />

      <div className="flex gap-1 mb-2 overflow-x-auto no-scrollbar">
        {['All', ...FUSION_CLASSES].map(c => (
          <button
            key={c}
            onClick={() => setCls(c)}
            className={`flex-shrink-0 px-2.5 py-1 rounded-full text-[10px] font-orbitron tracking-wider border transition-colors
              ${cls === c ? 'bg-sw-gold/20 border-sw-gold text-sw-gold' : `bg-sw-surface border-sw-border ${c === 'All' ? 'text-sw-dim' : CLASS_COLOR[c]}`}`}
          >
            {c.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] text-sw-dim font-rajdhani">
          {list.length === FUSION_RECIPES.length ? `${list.length} recipes` : `${list.length} of ${FUSION_RECIPES.length} recipes`}
        </span>
        <div className="flex gap-1">
          {SORTS.map(s => (
            <button
              key={s.value}
              onClick={() => setSort(s.value)}
              className={`px-2 py-0.5 rounded text-[9px] font-orbitron tracking-wider border
                ${sort === s.value ? 'bg-sw-gold/20 border-sw-gold text-sw-gold' : 'bg-sw-surface border-sw-border text-sw-dim'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        {list.map(r => (
          <div key={r.output} className="flex items-center gap-2.5 p-2 rounded-lg bg-sw-surface border border-sw-border">
            <Tile name={r.output} size="w-11 h-11" ring="border-teal-400 bg-teal-950/40" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="font-orbitron text-[12px] font-bold text-teal-300 truncate">{r.output}</span>
                <span className={`text-[10px] font-rajdhani font-semibold ${CLASS_COLOR[r.cls]}`}>{r.cls}</span>
                {r.protocol && <ProtocolChip />}
              </div>
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-1">
                {groupInputs(r.inputs).map(([name, n], i) => (
                  <span key={name} className="flex items-center gap-1">
                    {i > 0 && <span className="text-sw-muted text-xs">+</span>}
                    <Tile name={name} size="w-6 h-6" ring={q && name.includes(q) ? 'border-sw-gold' : 'border-sw-border'} />
                    <span className={`text-[11px] font-rajdhani font-semibold ${q && name.includes(q) ? 'text-sw-gold' : 'text-gray-200'}`}>
                      {n > 1 && <span className="text-sw-dim">{n}× </span>}{name}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
        {list.length === 0 && (
          <p className="text-xs text-sw-dim font-rajdhani text-center py-4">No recipes match.</p>
        )}
      </div>
    </>
  )
}
