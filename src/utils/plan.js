import { RARITY_ORDER, RARITY_LABEL } from './rarity'
import { FUSION_RECIPES, recipeFor } from '../data/fusions'

const rank = t => RARITY_ORDER.indexOf(t)

// One entry per droid required up to the target: first and last step, highest tier,
// and the highest tier still required after current progress (tierAhead).
export function summarizeDroids(requirements, target, current) {
  const byName = new Map()
  for (const req of requirements) {
    if (req.step > target) continue
    const { id, name, image_url: imageUrl } = req.droid
    const r = rank(req.rarity)
    let d = byName.get(name)
    if (!d) {
      d = { id, name, imageUrl, firstStep: req.step, lastStep: req.step, maxRarityRank: r, aheadRank: -1 }
      byName.set(name, d)
    }
    d.firstStep = Math.min(d.firstStep, req.step)
    d.lastStep = Math.max(d.lastStep, req.step)
    d.maxRarityRank = Math.max(d.maxRarityRank, r)
    if (req.step > current) d.aheadRank = Math.max(d.aheadRank, r)
  }
  for (const d of byName.values()) {
    d.maxRarity = RARITY_ORDER[d.maxRarityRank]
    d.tierAhead = d.aheadRank >= 0 ? RARITY_ORDER[d.aheadRank] : null
  }
  return byName
}

// A fusion droid counts toward each of its inputs' requirements at its tier or lower.
// owned: { [fusionOutput]: tier }. Returns droid name → { by, tier } for every still-needed droid whose
// remaining requirements an owned fusion fully meets. A fusion droid that is itself a requirement is
// not "covered" by owning it: you keep it to meet its own requirement.
export function computeCoverage(summary, current, owned) {
  const covered = new Map()
  for (const d of summary.values()) {
    if (d.lastStep <= current || !d.tierAhead) continue
    let best = null
    for (const r of FUSION_RECIPES.filter(r => r.inputs.includes(d.name))) {
      const tier = owned[r.output]
      if (tier && rank(tier) >= rank(d.tierAhead) && (!best || rank(tier) > rank(best.tier))) best = { by: r.output, tier }
    }
    if (best) covered.set(d.name, best)
  }
  return covered
}

// Recipes that would cover two or more still-needed droids with one fusion droid.
export function fusionSuggestions(summary, current, owned, covered) {
  const open = name => {
    const d = summary.get(name)
    return d && d.lastStep > current && !covered.has(name) ? d : null
  }
  return FUSION_RECIPES
    .map(r => {
      const droids = [...new Set([r.output, ...r.inputs])].map(open).filter(Boolean)
      if (droids.length < 2) return null
      const tier = RARITY_ORDER[Math.max(...droids.map(d => d.aheadRank))]
      if (owned[r.output] && rank(owned[r.output]) >= rank(tier)) return null
      return { recipe: r, tier, droids: droids.sort((a, b) => a.lastStep - b.lastStep) }
    })
    .filter(Boolean)
    .sort((a, b) => b.droids.length - a.droids.length || a.droids[0].lastStep - b.droids[0].lastStep)
}

// Status of any droid at current progress, for fusion recipe inputs (independent of search/sort).
export function makePlan(summary, current, droidImages) {
  return {
    statusOf(name) {
      const d = summary.get(name)
      if (!d) return { kind: 'none' }
      return d.lastStep > current ? { kind: 'needed', until: d.lastStep, tier: d.tierAhead } : { kind: 'sellable' }
    },
    imageOf: name => droidImages.get(name) ?? null,
  }
}

export function sortDroids(list, sort) {
  return [...list].sort((a, b) => {
    switch (sort) {
      case 'rarity':     return b.maxRarityRank - a.maxRarityRank || a.name.localeCompare(b.name)
      case 'name':       return a.name.localeCompare(b.name)
      case 'recentSell': return b.lastStep - a.lastStep || a.name.localeCompare(b.name)
      default:           return a.firstStep - b.firstStep || a.name.localeCompare(b.name)
    }
  })
}

// Droids required at one rebirth, with a short note for the Plan screen.
export function rebirthDroids(requirements, step, summary, covered, owned) {
  return requirements
    .filter(req => req.step === step)
    .map(req => {
      const { id, name, image_url: imageUrl } = req.droid
      const d = summary.get(name)
      const cover = covered.get(name)
      const recipe = recipeFor(name)
      let note
      if (cover) note = { text: `Covered by your ${cover.by}`, cls: 'text-teal-300' }
      else if (owned[name]) note = { text: `You own a ${RARITY_LABEL[owned[name]]} one`, cls: 'text-teal-300' }
      else if (recipe) note = { text: `Fusion · ${recipe.inputs.join(' + ')}`, cls: 'text-sw-dim' }
      else if (req.rarity.startsWith('kyber-')) note = { text: `Kyber, then roll ${RARITY_LABEL[req.rarity].split(' ')[0]} at the Huyang hologram`, cls: 'text-sw-dim' }
      else if (d && d.lastStep > step) note = { text: `Needed again until R${d.lastStep}`, cls: 'text-sw-dim' }
      else note = { text: 'Sellable after this rebirth', cls: 'text-emerald-400' }
      return { id, name, imageUrl, rarity: req.rarity, step, note }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

// Every rebirth in (from, target], with its droids.
export function roadmapSteps(requirements, from, target) {
  const byStep = new Map()
  for (const req of requirements) {
    if (req.step <= from || req.step > target) continue
    if (!byStep.has(req.step)) byStep.set(req.step, [])
    byStep.get(req.step).push({ name: req.droid.name, rarity: req.rarity })
  }
  return [...byStep.entries()]
    .sort(([a], [b]) => a - b)
    .map(([step, droids]) => ({ step, droids: droids.sort((a, b) => a.name.localeCompare(b.name)) }))
}
