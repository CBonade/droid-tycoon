import { useState } from 'react'
import { RARITY_ORDER, RARITY_LABEL, RARITY_STYLES, KYBER_COLORS } from '../utils/rarity'

const DROID_CLASSES = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic']
const CLASS_SHORT = { Common: 'Com', Rare: 'Rare', Epic: 'Epic', Legendary: 'Leg', Mythic: 'Myth' }
const CLASS_COLOR = {
  Common:    'text-gray-400',
  Rare:      'text-blue-400',
  Epic:      'text-purple-400',
  Legendary: 'text-amber-400',
  Mythic:    'text-rose-400',
}

// Chips to upgrade a slot INTO each tier (e.g. kyber = Stellar → Kyber)
const CHIP_UPGRADE_COSTS = {
  Common:    { gold: 10,   diamond: 25,   rainbow: 40,    beskar: 80,    galactic: 120,   stellar: 180,   kyber: 240 },
  Rare:      { gold: 30,   diamond: 60,   rainbow: 100,   beskar: 250,   galactic: 400,   stellar: 750,   kyber: 1000 },
  Epic:      { gold: 120,  diamond: 180,  rainbow: 240,   beskar: 2000,  galactic: 5000,  stellar: 8000,  kyber: 12000 },
  Legendary: { gold: 400,  diamond: 1200, rainbow: 2500,  beskar: 6000,  galactic: 16000, stellar: 24000, kyber: 30000 },
  Mythic:    { gold: 4000, diamond: 8000, rainbow: 14000, beskar: 30000, galactic: 60000, stellar: 90000, kyber: 110000 },
}

// Chips earned selling a droid of each tier (base droids sell for 0 chips)
const CHIP_SELL_VALUES = {
  Common:    { gold: 4,   diamond: 7,   rainbow: 10,  beskar: 13,  galactic: 16,  stellar: 19,  kyber: 22 },
  Rare:      { gold: 6,   diamond: 9,   rainbow: 12,  beskar: 15,  galactic: 18,  stellar: 21,  kyber: 24 },
  Epic:      { gold: 30,  diamond: 33,  rainbow: 36,  beskar: 39,  galactic: 42,  stellar: 45,  kyber: 48 },
  Legendary: { gold: 84,  diamond: 87,  rainbow: 90,  beskar: 93,  galactic: 96,  stellar: 99,  kyber: 102 },
  Mythic:    { gold: 192, diamond: 195, rainbow: 198, beskar: 201, galactic: 204, stellar: 207, kyber: 210 },
}

// Base-tier bay bonuses (%). Each tier multiplies them by its tier number: Base ×1 … Kyber ×8.
const PROTOCOL_DROIDS = [
  { name: 'SA-5',  cls: 'Rare',      cps: 8,  crafting: 120, source: 'World Mission Protocol Crates' },
  { name: 'LOM',   cls: 'Epic',      cps: 12, crafting: 180, source: 'World Mission Protocol Crates' },
  { name: 'PZ',    cls: 'Legendary', cps: 16, crafting: 240, source: 'World Mission Protocol Crates' },
  { name: 'TDA',   cls: 'Mythic',    cps: 20, crafting: 300, source: 'World Mission Protocol Crates' },
  { name: 'KL-NK', cls: 'Mythic',    cps: 25, crafting: 375, source: 'Fusion: 2× PZ + RIC' },
]

// Iconic droids and their perk, from gonk.tools. Nova cost is the Nova Shop price in crystals.
// An iconic's exclusive trait (if any) is looked up in SPECIAL_TRAITS by droid name.
const ICONIC_DROIDS = [
  { name: 'B2EMO',         type: 'Worker',    nova: 100,  perk: 'Double Scrap Credits and get 5 chips per salvage burst.' },
  { name: 'DJ R-3X',       type: 'Worker',    nova: 100,  perk: 'Double World Mission progress.' },
  { name: 'D-O',           type: 'Worker',    nova: 100,  perk: 'Halve Fusion time.' },
  { name: 'BB-8',          type: 'Astromech', nova: 100,  perk: 'Get 100% more Upgrade Chips.' },
  { name: 'CB-23',         type: 'Astromech', nova: 250,  perk: 'Unlock the secret Astromech mission.' },
  { name: 'R2-D2',         type: 'Astromech', nova: 200,  perk: 'Get two crates from the R2-D2 mission.' },
  { name: 'Chopper',       type: 'Astromech', nova: 100,  perk: 'Add 50% to Critical Chance and Critical Amount.' },
  { name: 'Mister Bones',  type: 'Battle',    nova: 100,  perk: 'Double Companion damage.' },
  { name: 'IG-11 Marshal', type: 'Battle',    nova: 100,  perk: 'Gain a shield while carrying a blueprint.' },
  { name: 'WG-22',         type: 'Battle',    nova: 100,  perk: 'Double the Flawless chance.' },
  { name: 'B1 MERCENARY',  type: 'Battle',    nova: null, perk: 'Double Cantina rewards.' },
  { name: 'C-3PO',         type: 'Protocol',  nova: 200,  perk: 'Double the droid sell value.' },
  { name: 'SCOURGE PRIME', type: 'Protocol',  nova: 100,  perk: 'Apply Hive Mind while working.' },
]

// Rollable droid traits, from gonk.tools. Values by trait rarity (Default/Gold/Diamond/Rainbow).
// Slot says where the trait applies: the droid working (Worker, Astromech), as Companion, or at Fusion.
const TRAITS = [
  { name: 'Credit Per Second Multiplier', slot: 'Worker, Astromech', values: ['10%', '20%', '35%', '50%'] },
  { name: 'Pickaxe Level',                slot: 'Companion',         values: ['2', '4', '6', '10'] },
  { name: 'Health',                       slot: 'Companion',         values: ['50', '100', '150', '250'] },
  { name: 'Crafting Speed',               slot: 'Companion',         values: ['5%', '10%', '15%', '25%'] },
  { name: 'Critical Chance',              slot: 'Companion',         values: ['5%', '10%', '15%', '25%'] },
  { name: 'Critical Amount',              slot: 'Companion',         values: ['10%', '20%', '30%', '50%'] },
  { name: 'Upgrade Chip Bonus',           slot: 'Companion',         values: ['20%', '40%', '60%', '100%'] },
  { name: 'Scrap Specialist',             slot: 'Companion',         values: ['10%', '20%', '30%', '50%'] },
  { name: 'Fusion Expert',                slot: 'Companion',         values: ['20%', '40%', '70%', '100%'] },
  { name: 'Mission Efficiency',           slot: 'Worker, Astromech', values: ['5%', '10%', '15%', '25%'] },
  { name: 'Offline Earnings',             slot: 'Worker, Astromech', values: ['2%', '4%', '6%', '10%'] },
]

// Special traits have one fixed effect instead of rarity values. `slot` is a slot name
// or, for an iconic's exclusive trait, that droid's name.
const SPECIAL_TRAITS = [
  { name: 'Passive Credits',      slot: 'Companion',     effect: 'Collect 25% of income every 5 seconds.' },
  { name: 'Overclocked',          slot: 'Companion',     effect: 'Double the Companion bonus.' },
  { name: 'Chip Finder',          slot: 'Companion',     effect: 'Get 100% more Upgrade Chips from builds.' },
  { name: 'Fusion Preservation',  slot: 'Fusion',        effect: 'Keep this droid after Fusion. The Trait then locks.' },
  { name: 'Golden Splash Refill', slot: 'Companion',     effect: 'Get a Gold Splash every 2 minutes while hitting the Depot.' },
  { name: 'Lifesteal',            slot: 'Mister Bones',  effect: 'Recover 20% health per elimination.' },
  { name: 'Blueprint Protector',  slot: 'IG-11 Marshal', effect: 'Other players cannot collect your blueprints.' },
  { name: 'Fusion Master',        slot: 'D-O',           effect: 'Keep the Companion bonus while working.' },
  { name: 'Crit Expert',          slot: 'Chopper',       effect: 'Guarantee the first Multi Crit.' },
  { name: 'Double Crate Chance',  slot: 'R2-D2',         effect: 'Get a 50% chance of two Astromech crates.' },
  { name: 'Droid Sell Master',    slot: 'C-3PO',         effect: 'Keep the Companion bonus while working.' },
  { name: 'Upgrade Chip Master',  slot: 'BB-8',          effect: 'Keep the Companion bonus while working.' },
  { name: 'World Mission Master', slot: 'DJ R-3X',       effect: 'Keep the Companion bonus while working.' },
  { name: 'Flawless Duplicator',  slot: 'WG-22',         effect: 'Get a blueprint from a Flawless build.' },
  { name: 'Hyperdrive',           slot: 'CB-23',         effect: 'Triple the CB-23 mission rewards.' },
  { name: 'Hive Mind Master',     slot: 'Scourge Prime', effect: 'Add 5 to the Hive Mind count.' },
]

function exclusiveTrait(droidName) {
  return SPECIAL_TRAITS.find(t => t.slot.toUpperCase() === droidName.toUpperCase()) ?? null
}

export const SRB_REWARDS = [
  { rb: 12, crystals: 11,  creditMult: 22,   xpMult: 110  },
  { rb: 13, crystals: 16,  creditMult: 32,   xpMult: 160  },
  { rb: 14, crystals: 22,  creditMult: 44,   xpMult: 220  },
  { rb: 15, crystals: 29,  creditMult: 58,   xpMult: 290  },
  { rb: 16, crystals: 37,  creditMult: 74,   xpMult: 370  },
  { rb: 17, crystals: 46,  creditMult: 92,   xpMult: 460  },
  { rb: 18, crystals: 56,  creditMult: 112,  xpMult: 560  },
  { rb: 19, crystals: 67,  creditMult: 134,  xpMult: 670  },
  { rb: 20, crystals: 79,  creditMult: 158,  xpMult: 790  },
  { rb: 21, crystals: 92,  creditMult: 184,  xpMult: 920  },
  { rb: 22, crystals: 106, creditMult: 212,  xpMult: 1060 },
  { rb: 23, crystals: 121, creditMult: 242,  xpMult: 1210 },
  { rb: 24, crystals: 137, creditMult: 274,  xpMult: 1370 },
  { rb: 25, crystals: 154, creditMult: 308,  xpMult: 1540 },
  { rb: 26, crystals: 172, creditMult: 344,  xpMult: 1720 },
  { rb: 27, crystals: 191, creditMult: 382,  xpMult: 1910 },
  { rb: 28, crystals: 211, creditMult: 422,  xpMult: 2110 },
  { rb: 29, crystals: 232, creditMult: 464,  xpMult: 2320 },
  { rb: 30, crystals: 254, creditMult: 508,  xpMult: 2540 },
  { rb: 31, crystals: 277, creditMult: 554,  xpMult: 2770 },
  { rb: 32, crystals: 301, creditMult: 602,  xpMult: 3010 },
  { rb: 33, crystals: 326, creditMult: 652,  xpMult: 3260 },
  { rb: 34, crystals: 352, creditMult: 704,  xpMult: 3520 },
  { rb: 35, crystals: 379, creditMult: 758,  xpMult: 3790 },
  { rb: 36, crystals: 407, creditMult: 814,  xpMult: 4070 },
  { rb: 37, crystals: 436, creditMult: 872,  xpMult: 4360 },
  { rb: 38, crystals: 466, creditMult: 932,  xpMult: 4660 },
  { rb: 39, crystals: 497, creditMult: 994,  xpMult: 4970 },
  { rb: 40, crystals: 529, creditMult: 1058, xpMult: 5290 },
  { rb: 41, crystals: 562, creditMult: 1124, xpMult: 5620 },
  { rb: 42, crystals: 596, creditMult: 1192, xpMult: 5960 },
  { rb: 43, crystals: 631, creditMult: 1262, xpMult: 6310 },
  { rb: 44, crystals: 667, creditMult: 1334, xpMult: 6670 },
  { rb: 45, crystals: 704, creditMult: 1408, xpMult: 7040 },
  { rb: 46, crystals: 742, creditMult: 1484, xpMult: 7420 },
  { rb: 47, crystals: 781, creditMult: 1562, xpMult: 7810 },
  { rb: 48, crystals: 821, creditMult: 1642, xpMult: 8210 },
  { rb: 49, crystals: 862, creditMult: 1724, xpMult: 8620 },
  { rb: 50, crystals: 904, creditMult: 1808, xpMult: 9040 },
]

// Collapsible so the tab stays short as reference sections accumulate.
function Section({ title, defaultOpen = false, children }) {
  return (
    <details open={defaultOpen} className="group mb-3 rounded-lg border border-sw-border bg-sw-surface/40">
      <summary className="flex items-center justify-between px-3 py-2.5 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
        <h3 className="font-orbitron text-xs text-sw-gold tracking-widest uppercase">{title}</h3>
        <span className="text-sw-dim text-[10px] font-orbitron transition-transform group-open:rotate-90">▶</span>
      </summary>
      <div className="px-3 pb-3">{children}</div>
    </details>
  )
}

function Segmented({ options, value, onChange }) {
  return (
    <div className="flex gap-1.5 mb-2">
      {options.map(o => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 py-1.5 rounded-md text-[10px] font-orbitron tracking-wider border transition-colors
            ${value === o.value ? 'bg-sw-gold/20 border-sw-gold text-sw-gold' : 'bg-sw-surface border-sw-border text-sw-dim'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function TierPill({ tier }) {
  return (
    <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-orbitron ${RARITY_STYLES[tier].badge}`}>
      {RARITY_LABEL[tier]}
    </span>
  )
}

// Tiers as rows, droid classes as columns — eight tiers don't fit across a phone screen.
function ChipTable({ data, note }) {
  const classes = DROID_CLASSES.filter(cls => data[cls])
  const tiers = RARITY_ORDER.filter(t => classes.some(cls => data[cls][t] != null))
  const cols = { gridTemplateColumns: `4.75rem repeat(${classes.length}, minmax(0, 1fr))` }

  return (
    <>
      {note && <p className="text-[11px] text-sw-muted font-rajdhani mb-2">{note}</p>}
      <div className="rounded-lg border border-sw-border overflow-hidden text-xs font-rajdhani">
        <div className="grid bg-sw-surface px-3 py-2 text-[10px] font-orbitron tracking-wider" style={cols}>
          <span className="text-sw-muted">Tier</span>
          {classes.map(cls => <span key={cls} className={`text-right ${CLASS_COLOR[cls]}`}>{CLASS_SHORT[cls]}</span>)}
        </div>
        {tiers.map((tier, i) => (
          <div key={tier} className={`grid items-center px-3 py-2 ${i % 2 === 0 ? 'bg-sw-void' : 'bg-sw-deep'}`} style={cols}>
            <span><TierPill tier={tier} /></span>
            {classes.map(cls => (
              <span key={cls} className="text-right text-white tabular-nums">{data[cls][tier]?.toLocaleString() ?? '—'}</span>
            ))}
          </div>
        ))}
      </div>
    </>
  )
}

function ProtocolTable() {
  const [picked, setPicked] = useState('TDA')
  const droid = PROTOCOL_DROIDS.find(d => d.name === picked)

  return (
    <>
      <p className="text-[11px] text-sw-muted font-rajdhani mb-2">
        Each droid bay has one protocol slot for credits per second and one for crafting speed. The bonus applies to that bay.
      </p>
      <Segmented
        options={PROTOCOL_DROIDS.map(d => ({ value: d.name, label: d.name }))}
        value={picked}
        onChange={setPicked}
      />
      <p className="text-[11px] text-sw-dim font-rajdhani mb-2">From: {droid.source}</p>
      <div className="rounded-lg border border-sw-border overflow-hidden text-xs font-rajdhani">
        <div className="grid grid-cols-3 bg-sw-surface px-3 py-2 text-[10px] font-orbitron tracking-wider">
          <span className={CLASS_COLOR[droid.cls]}>{droid.cls}</span>
          <span className="text-right text-sw-gold">CPS</span>
          <span className="text-right text-emerald-400">Crafting</span>
        </div>
        {RARITY_ORDER.filter(t => !KYBER_COLORS.includes(t)).map((tier, i) => (
          <div key={tier} className={`grid grid-cols-3 items-center px-3 py-2 ${i % 2 === 0 ? 'bg-sw-void' : 'bg-sw-deep'}`}>
            <span><TierPill tier={tier} /></span>
            <span className="text-right text-sw-gold tabular-nums">+{(droid.cps * (i + 1)).toLocaleString()}%</span>
            <span className="text-right text-emerald-400 tabular-nums">+{(droid.crafting * (i + 1)).toLocaleString()}%</span>
          </div>
        ))}
      </div>
    </>
  )
}

// Static game reference: Super Rebirth rewards, upgrade chips and protocol droids.
function slug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

function IconicCard({ droid }) {
  const trait = exclusiveTrait(droid.name)
  return (
    <div className="flex gap-3 p-2.5 rounded-lg bg-sw-void border border-sw-border">
      <div className="relative w-11 h-11 flex-shrink-0 rounded-lg overflow-hidden flex items-center justify-center
                      bg-sw-surface border border-amber-400/50 font-orbitron text-[9px] font-bold text-sw-dim">
        {droid.name.replace(/[^A-Z0-9]/gi, '').slice(0, 3).toUpperCase()}
        <img src={`/droids/${slug(droid.name)}/base.webp`} alt="" loading="lazy"
             className="absolute inset-0 w-full h-full object-contain"
             onError={e => { e.currentTarget.style.display = 'none' }} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-orbitron text-[12px] font-bold text-amber-300">{droid.name}</span>
          <span className="text-[10px] font-rajdhani font-semibold text-sw-dim">{droid.type}</span>
          {droid.nova != null && <span className="text-[10px] font-rajdhani font-semibold text-cyan-300">{droid.nova} ✦</span>}
        </div>
        <p className="mt-0.5 text-[12px] font-rajdhani leading-snug text-gray-200">{droid.perk}</p>
        {trait && (
          <p className="mt-0.5 text-[11px] font-rajdhani leading-snug text-indigo-300">
            Exclusive trait — {trait.name}: <span className="text-indigo-200">{trait.effect}</span>
          </p>
        )}
      </div>
    </div>
  )
}

function IconicSection() {
  return (
    <>
      <p className="text-[11px] text-sw-muted font-rajdhani mb-2">
        Iconic droids give a perk instead of worker income. ✦ is the Nova Shop price in Nova Crystals.
        After a Super Rebirth, owned iconics are repurchased from the Loadlifter for 1M credits each.
      </p>
      <div className="flex flex-col gap-1.5">
        {ICONIC_DROIDS.map(d => <IconicCard key={d.name} droid={d} />)}
      </div>
    </>
  )
}

const TRAIT_RARITIES = ['default', 'gold', 'diamond', 'rainbow']

function TraitsSection() {
  return (
    <>
      <p className="text-[11px] text-sw-muted font-rajdhani mb-2">
        Scan a droid with a Trait Scanner to see its trait. Unlocking a trait costs 3× the droid's blueprint
        price; the first reroll costs the blueprint price in credits, and each reroll after that costs 25% more.
        Trait values scale with the trait's own rarity.
      </p>
      <div className="rounded-lg border border-sw-border overflow-hidden text-xs font-rajdhani mb-3">
        <div className="grid grid-cols-[1fr_repeat(4,2.6rem)] bg-sw-surface px-3 py-2 text-[10px] font-orbitron tracking-wider">
          <span className="text-sw-muted">Trait</span>
          <span className="text-right text-gray-400">Def</span>
          <span className="text-right text-amber-400">Gold</span>
          <span className="text-right text-cyan-300">Dia</span>
          <span className="text-right text-pink-400">Rain</span>
        </div>
        {TRAITS.map((t, i) => (
          <div key={t.name} className={`grid grid-cols-[1fr_repeat(4,2.6rem)] items-center px-3 py-2 ${i % 2 === 0 ? 'bg-sw-void' : 'bg-sw-deep'}`}>
            <span className="pr-2">
              <span className="block text-white font-semibold leading-tight">{t.name}</span>
              <span className="block text-[10px] text-sw-dim leading-tight">{t.slot}</span>
            </span>
            {t.values.map((v, j) => (
              <span key={TRAIT_RARITIES[j]} className="text-right text-white tabular-nums">{v}</span>
            ))}
          </div>
        ))}
      </div>
      <p className="text-[10px] font-orbitron tracking-widest text-sw-dim uppercase mb-1.5">Special traits</p>
      <div className="rounded-lg border border-sw-border overflow-hidden text-xs font-rajdhani">
        {SPECIAL_TRAITS.map((t, i) => (
          <div key={t.name} className={`px-3 py-2 ${i % 2 === 0 ? 'bg-sw-void' : 'bg-sw-deep'}`}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-white font-semibold">{t.name}</span>
              <span className="text-[10px] text-sw-dim flex-shrink-0">{t.slot}</span>
            </div>
            <p className="text-[11px] text-gray-300 leading-snug">{t.effect}</p>
          </div>
        ))}
      </div>
    </>
  )
}

export default function Reference() {
  const [chipMode, setChipMode] = useState('upgrade')

  return (
    <div className="p-4">
      <Section title="Super Rebirth Rewards" defaultOpen>
        <div className="rounded-lg border border-sw-border overflow-hidden text-xs font-rajdhani">
          <div className="grid grid-cols-4 bg-sw-surface px-3 py-2 text-[10px] font-orbitron tracking-wider text-sw-muted">
            <span>Rebirth</span>
            <span className="text-center text-cyan-300">Nova ✦</span>
            <span className="text-center text-sw-gold">Credits</span>
            <span className="text-center text-emerald-400">XP</span>
          </div>
          {SRB_REWARDS.map((row, i) => (
            <div key={row.rb} className={`grid grid-cols-4 px-3 py-2 ${i % 2 === 0 ? 'bg-sw-void' : 'bg-sw-deep'}`}>
              <span className="font-bold text-white">RB{row.rb}</span>
              <span className="text-center text-cyan-300">{row.crystals}</span>
              <span className="text-center text-sw-gold">+{row.creditMult}%</span>
              <span className="text-center text-emerald-400">+{row.xpMult}%</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Upgrade Chips">
        <Segmented
          options={[{ value: 'upgrade', label: 'UPGRADE COST' }, { value: 'sell', label: 'SELL VALUE' }]}
          value={chipMode}
          onChange={setChipMode}
        />
        {chipMode === 'upgrade'
          ? <ChipTable data={CHIP_UPGRADE_COSTS} note="Chips to upgrade a droid slot into each tier, from the tier below" />
          : <ChipTable data={CHIP_SELL_VALUES} note="Chips earned when selling a droid of each tier" />}
      </Section>

      <Section title="Protocol Droids">
        <ProtocolTable />
      </Section>

      <Section title="Iconic Droids">
        <IconicSection />
      </Section>

      <Section title="Droid Traits">
        <TraitsSection />
      </Section>
    </div>
  )
}
