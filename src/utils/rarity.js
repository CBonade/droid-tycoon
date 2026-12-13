// Kyber colors rank above plain Kyber (any active color). A higher color is assumed to meet a
// lower color's requirement, matching gonk.tools' rarity ranks.
export const RARITY_ORDER = ['base', 'gold', 'diamond', 'rainbow', 'beskar', 'galactic', 'stellar', 'kyber', 'kyber-blue', 'kyber-purple', 'kyber-yellow']
export const KYBER_COLORS = ['kyber-blue', 'kyber-purple', 'kyber-yellow']

// The crafted tier a rarity sits on: every Kyber color is a Kyber droid with a rolled color
export function craftTier(rarity) {
  return rarity.startsWith('kyber') ? 'kyber' : rarity
}

export function maxRarity(rarities) {
  const best = Math.max(...rarities.map(r => RARITY_ORDER.indexOf(r)))
  return RARITY_ORDER[best]
}

export const RARITY_LABEL = {
  base:    'Base',
  gold:    'Gold',
  diamond: 'Diamond',
  rainbow: 'Rainbow',
  beskar:  'Beskar',
  galactic: 'Galactic',
  stellar:  'Stellar',
  kyber:    'Kyber',
  'kyber-blue':   'Blue Kyber',
  'kyber-purple': 'Purple Kyber',
  'kyber-yellow': 'Yellow Kyber',
}

export const RARITY_STYLES = {
  base: {
    badge: 'bg-gray-600 text-gray-200',
    glow:  '',
  },
  gold: {
    badge: 'bg-amber-500 text-amber-950 font-bold shadow-rarity-gold',
    glow:  'shadow-rarity-gold',
  },
  diamond: {
    badge: 'bg-cyan-400 text-cyan-950 font-bold shadow-rarity-diamond',
    glow:  'shadow-rarity-diamond',
  },
  rainbow: {
    badge: 'rainbow-badge text-gray-900 font-bold shadow-rarity-rainbow',
    glow:  'shadow-rarity-rainbow',
  },
  beskar: {
    badge: 'beskar-badge text-slate-900 font-bold shadow-rarity-beskar',
    glow:  'shadow-rarity-beskar',
  },
  galactic: {
    badge: 'galactic-badge text-white font-bold shadow-rarity-galactic',
    glow:  'shadow-rarity-galactic',
  },
  stellar: {
    badge: 'stellar-badge text-amber-950 font-bold shadow-rarity-stellar',
    glow:  'shadow-rarity-stellar',
  },
  kyber: {
    badge: 'kyber-badge text-white font-bold shadow-rarity-kyber',
    glow:  'shadow-rarity-kyber',
  },
  'kyber-blue': {
    badge: 'kyber-blue-badge text-white font-bold shadow-rarity-kyber-blue',
    glow:  'shadow-rarity-kyber-blue',
  },
  'kyber-purple': {
    badge: 'kyber-purple-badge text-white font-bold shadow-rarity-kyber-purple',
    glow:  'shadow-rarity-kyber-purple',
  },
  'kyber-yellow': {
    badge: 'kyber-yellow-badge text-amber-950 font-bold shadow-rarity-kyber-yellow',
    glow:  'shadow-rarity-kyber-yellow',
  },
}

export const CYCLE_IDENTIFIERS = {
  1: ['CB', 'PIT', 'DRK-1 PROBE'],
  2: ['MOUSE', 'GONK', 'ID10'],
  3: ['MOUSE', 'PIT', 'GONK'],
  4: ['ID10', 'PIT', 'DRK-1 PROBE'],
  5: ['ID10', 'MOUSE', 'GONK'],
  6: ['GONK', 'MOUSE', 'ID10'],
}

// Cycles 2, 5 and 6 share the same Rebirth 1 trio — the Rebirth 2 droids tell them apart.
export const CYCLE_TIEBREAKERS = {
  2: 'R2: SENATE HOVERCAM',
  5: 'R2: IMPERIAL PROBE',
  6: 'R2: EG-58',
}

export const STEP_COSTS = {
  1: '10K',   2: '150K',  3: '975K',  4: '2.95M',
  5: '5.35M', 6: '9.85M', 7: '14.5M', 8: '36M',
  9: '89M',   10: '220M', 11: '550M', 12: '1.36B',
  13: '3.4B', 14: '8.45B',15: '21B',  16: '52B',
  17: '130B', 18: '325B', 19: '810B', 20: '2T',
  21: '3T',   22: '4.5T', 23: '6T',   24: '9T',
  25: '13.5T',26: '21T',  27: '32T',  28: '45T',
  29: '68T',  30: '100T', 31: '150T', 32: '230T',
  33: '345T', 34: '520T', 35: '778T', 36: '1.2Qa',
  37: '2.5Qa', 38: '4.5Qa', 39: '8Qa',  40: '15Qa',
  41: '25Qa',  42: '42Qa',  43: '70Qa', 44: '115Qa',
  45: '190Qa', 46: '310Qa', 47: '500Qa', 48: '800Qa',
  49: '1.3Qi', 50: '2.1Qi',
}


export const MIN_STEP = 1
// Super Rebirth unlocks once you reach this rebirth level
export const MIN_SUPER_REBIRTH = 12
export const MAX_CYCLE = 6
export const MAX_STEP = 50
export const DEFAULT_TARGET = 20

export const MIN_CURRENT = 0
export const DEFAULT_CURRENT = 0
