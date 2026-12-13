# Droid Tycoon Planner

Mobile-first PWA for planning Super Rebirth targets in Star Wars: Droid Tycoon (Fortnite).

## Stack

- **Frontend**: React + Vite 7 + Tailwind CSS, deployed to Vercel (auto-deploy on push to main)
- **Backend**: Supabase (Postgres + RLS, no auth) — shared project `bbfnwswogaesrpifuoht` with sprite-tracker
- **Repo**: github.com/CBonade/droid-tycoon (commit directly to main, no branches/PRs)

## Scope discipline

Change only what was asked. When adding new game data (new rebirth steps, tiers, reference rows), leave existing data alone and don't propose "corrections" to it — the existing requirements have been checked in-game, and a disagreeing wiki or guide is not a reason to touch them. If a source conflicts with existing data, mention it only when asked.

## Environment variables

Create a `.env` file (gitignored) with:
```
VITE_SUPABASE_URL=https://bbfnwswogaesrpifuoht.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key — same as sprite-tracker>
```

`VITE_` vars are baked into the client bundle at build time. Vercel env var changes require a redeploy.

## Schema changes

Shares its Supabase project (`bbfnwswogaesrpifuoht`) with sprite-tracker. For schema **and data** changes (new tables/columns/constraints, or bulk requirement edits), run SQL against the Supabase Management API query endpoint, authenticated with the Supabase CLI login token (`npx supabase login`) — sprite-tracker's `CLAUDE.md` "Schema changes" section is the canonical write-path doc for the shared project and has the exact steps.

## Data model

All tables are prefixed `droid_tycoon_` to avoid collisions with sprite-tracker.

**`droid_tycoon_droids`**: `id`, `name` (unique), `image_url` (nullable)

**`droid_tycoon_requirements`**: `id`, `cycle` (1–6), `step` (1–50), `droid_id` → droids, `rarity` (base/gold/diamond/rainbow/beskar/galactic/stellar/kyber/kyber-blue/kyber-purple/kyber-yellow)

All three ranges are enforced by CHECK constraints (`droid_tycoon_requirements_cycle_check`, `droid_tycoon_requirements_step_check`, `droid_tycoon_requirements_rarity_check`), so a new cycle, step range, or tier needs a constraint change in the live DB (and in `supabase/schema.sql`) before rows can be inserted.

Steps 36–50 are Kyber requirements. A Kyber droid's color (Green/Blue/Purple/Yellow) is rolled at the Huyang hologram; an inactive Kyber counts for nothing. Plain `kyber` means any active color. From Rebirth 43 some requirements name a color (`kyber-blue`, `kyber-purple`, `kyber-yellow`), ranked in that order above plain Kyber; the app assumes a higher color meets a lower color's requirement (gonk.tools ranks them the same way). `craftTier()` in `rarity.js` maps every color back to `kyber`.

No auth — both tables have RLS enabled with a public SELECT policy.

## Setup (first time)

1. Run `supabase/schema.sql` in the Supabase SQL editor
2. Run `supabase/seed.sql` in the Supabase SQL editor
3. Create `.env` as shown above
4. `npm install`
5. `npm run gen-icons` (generates PWA icons in `public/`)
6. `npm run dev`

## How the app works

Four tabs (`Chrome.jsx`): **Plan**, **Droids**, **Fusions**, **Reference**. Progress (cycle, rebirth, target) sits in one status bar at the top; tapping it opens the **progress sheet**. The droid and coverage logic is in `src/utils/plan.js`; `App.jsx` holds state and wires the views.

- **Progress sheet** (`ProgressSheet.jsx`; a bottom sheet on the phone, a centered panel in the wide layout):
  - **Cycle** (1–`MAX_CYCLE`, currently 6), one row of buttons, with the selected cycle's Rebirth 1 trio from `CYCLE_IDENTIFIERS` in `src/utils/rarity.js` underneath. Cycles 2, 5 and 6 share the same Rebirth 1 trio (ID10/MOUSE/GONK); `CYCLE_TIEBREAKERS` supplies a distinguishing Rebirth 2 droid shown with the trio. Requirements are fetched per cycle; the fetch ignores replies for a cycle that is no longer selected, so a slow earlier request can't overwrite the current cycle's list
  - **Rebirth now** (`current`, min 0) and **Target** (min 1); both max `MAX_STEP` (50). Target shows the credits from `STEP_COSTS`
  - **Super Rebirth** (`SuperRebirthButton.jsx`): unlocks at `MIN_SUPER_REBIRTH` (Rebirth 12, where Super Rebirth rewards start). Tap, then Confirm, to move to the next cycle (cycle 6 wraps to 1) at Rebirth 0; Target is kept and the owned-fusions list is cleared (the base starts over). Shows the reward for super-rebirthing at the current level, from `SRB_REWARDS` in `Reference.jsx`
- **Plan** (`PlanView.jsx`): the next rebirth's droids (`step === current + 1`) as cards with a note each (covered by an owned fusion, you own it, its fusion recipe, the Kyber color to roll, needed again until R<n>, or sellable after this rebirth); one **fusion tip** (the top "worth fusing" suggestion, preferring one that involves the next rebirth); and a **roadmap** of every later rebirth up to Target with its droids and tiers. At or past Target it links to the progress sheet instead
- **Droids** (`DroidsView.jsx`): built from `droid_tycoon_requirements` up to Target, one entry per droid: first-appearance step, highest tier needed (`maxRarity`, the badge), last-needed step (the "safe to sell" point)
  - **Still needed**: last-needed step ahead of current and not covered by an owned fusion. Droids an owned fusion fully covers are listed in a **Covered by your fusions** group above it
  - **Ready to sell**: last-needed step at or before current, plus covered droids. Droids that became sellable *exactly at* current are flagged **new** (`isNew`); switching here defaults the sort to newest-sellable-first (`recentSell`, an option only on this list)
  - Sort by first-needed step (default), rarity or name; free-text name search. Cards also say "You own a <tier> one" for an owned fusion droid that is a requirement itself (you keep it; it is not covered)
- **Fusion coverage**: a fusion droid counts toward rebirth requirements for each of its inputs at its own tier or lower (a repeated input counts once). A still-needed droid is **covered** when an owned fusion with it as an input is at or above the highest tier it still needs (`computeCoverage`). Owning a fusion droid doesn't cover that droid's own requirement
- **Fusions** (`FusionsView.jsx`):
  - **My fusions**: the fusion droids you own and their tier, saved on this device (`dt_fusions` in localStorage, not in the URL). Each shows every droid it counts as: *covers to R<n>*, *needs <tier>* (tier too low), *not needed*, or *keep to R<n>* for the fusion droid itself. Add one with the picker under the list
  - **Worth fusing for this plan** (`fusionSuggestions`): recipes whose output and inputs include two or more still-needed, uncovered droids, with the tier that would cover them all. "I have one" adds it to My fusions at that tier
  - **All recipes** (`FusionRecipes.jsx`): every recipe in `FUSION_RECIPES`, with a search that matches the output or any input, a class filter, and sort by class or name
- **Reference** (`Reference.jsx`): static lookup tables, not tied to any specific droid or DB row (see "Reference data" below)
- **Portraits** follow the tier the card is about: Still needed and Ready to sell show the droid's highest needed tier (matching the badge); the Plan's next-rebirth cards show the tier that step requires. Kyber cards show the Stellar portrait (no Kyber art exists yet). See "Droid portraits" below.
- **Fusion panel** (tap a card): cards expand to show
  - a **Tier up** line — "Fuse 3× <tier below> X to get 1× <tier> X" (Still needed and Plan only, for any tier above base; Kyber colors add the color to roll at the Huyang hologram);
  - every **exclusive fusion recipe** the droid is an input to, with each input tagged by its status at current progress: *Need to R<n>* (still required), *Sellable*, or *Not in plan* (outside the Target range). A note under each recipe says whether every input is sellable (fuse instead of selling), which inputs aren't in the plan, or, when an input is still needed, the tier the fused droid must reach to keep counting for it.
  - a **Fuse** line on cards for fusion droids that are themselves requirements (Rebirth 41 on): the recipe and the tier its inputs need (Still needed and Plan only).
  - Recipe inputs carry a teal **FUSION** chip (**FUSION ×N** for multiple recipes; **FUSION INPUT** on Ready to sell). On Ready to sell only recipe inputs expand. Status is computed from all requirements up to Target, independent of the search box.
  - Recipes live in `src/data/fusions.js` (`FUSION_RECIPES`). Fusion droids that are rebirth requirements (Rebirth 41 on) are also in the database; the rest exist only in `fusions.js`. Every fusion droid's base portrait is at `/droids/<slug>/base.webp`.
- **Layouts**, chosen by `WIDE_QUERY` in `src/utils/wideQuery.js` (760px wide and up), which both Tailwind's `wide:` screen and the `useWide()` hook read:
  - **Phone** (below 760px): status bar, the selected tab scrolling in between, tab bar at the bottom. This covers phones, the iPhone Duo's cover screen either way up (382–466pt upright, up to about 680pt sideways) and the Duo's open screen held upright (about 669pt wide per WebKit's Safari 27.1 viewport table)
  - **Wide** (760px and up: the open Duo held sideways, about 870–950pt, and tablets): a **side rail** on the left with the progress block (opens the sheet) and Droids/Fusions/Reference; **Plan** is always the left pane and the rail's tab the right pane, each scrolling on its own. The Plan tab shows Droids on the right
  - Layout follows the viewport only, so folding, unfolding or rotating switches in place without losing state. The root pads by the left/right safe-area insets, since the Duo's cover screen puts the status bar in a column on the right in a home-screen web app. Web content can't use the strip on the right of the Duo's screens that iOS reserves for controls (Safari 27.1 doesn't extend pages under it)
- State (cycle, target, current) lives in URL params (`?cycle=2&target=20&current=14`) + localStorage (`dt_` prefix) — no login required, links are shareable. The selected tab (`dt_tab`) and owned fusions (`dt_fusions`) are localStorage only

## Reference data (chip economy, Super Rebirth rewards, protocol droids, iconics, traits)

All of this lives hardcoded in `src/components/Reference.jsx` — it is general game reference info, not derived from the database. Update it there directly when Epic changes these numbers; there is no ingestion script for it. Source for chips, protocol bonuses, iconic perks and traits: [gonk.tools/wiki](https://gonk.tools/wiki) (droid catalogue per rarity, its Upgrade Costs tab, and its Guides section). The Reference tab renders each block as a collapsible section (`Section`, a styled `<details>`); only Super Rebirth Rewards starts open.

- **Super Rebirth Rewards** (`SRB_REWARDS`): per Rebirth level 12–50, the crystal reward and the credit/XP multiplier bonuses earned.
- **Upgrade Chips** — one table with an Upgrade cost / Sell value toggle, tiers as rows and droid classes as columns (eight tiers don't fit across a phone):
  - `CHIP_UPGRADE_COSTS`: chips to upgrade a slot *into* each tier from the tier below, Gold through Kyber, all five classes.
  - `CHIP_SELL_VALUES`: chips earned selling a droid of each tier, Gold through Kyber, all five classes (Base droids sell for 0 chips).
  - `ChipTable` draws one column per class and one row per tier present in the data, so the tables can carry different class or tier sets without breaking.
- **Protocol Droids** (`PROTOCOL_DROIDS`): SA-5 (Rare), LOM (Epic), PZ (Legendary), TDA (Mythic), KL-NK (Mythic). Each droid bay has one protocol slot for credits per second and one for crafting speed; a protocol droid gives a CPS bonus or a crafting-speed bonus to that bay depending on the slot. Only the Base-tier percentages are stored — each tier multiplies them by its tier number (Base ×1 … Kyber ×8), which matches gonk.tools through Stellar; gonk.tools derives the Kyber value with the same formula. Each entry's `source` says where to get it, shown under the picker: the four crate droids come from World Mission Protocol Crates; KL-NK is fusion-only (2× PZ + RIC) and is the strongest non-iconic protocol droid (base +25% CPS / +375% crafting vs TDA's +20%/+300%). KL-NK's numbers come from its page on the game's community wiki (gonk.tools carries bay bonuses only for the four crate droids); that wiki states them as a Region Credits multiplier and a +N/s crafting rate — ×1.25 ≡ +25% and +3.75/s ≡ +375%, which fits the same ×tier formula. KL-NK's recipe in `fusions.js` carries `protocol: true`, which the fusion views render as a PROTOCOL chip (`ProtocolChip` in `FusionRecipes.jsx`). C-3PO is also typed Protocol in-game but is an Iconic with no bay bonus, so it isn't listed.
- **Iconic Droids** (`ICONIC_DROIDS`): all 13 iconics with type, Nova Shop price in Nova Crystals (`nova`, null when not sold there — B1 MERCENARY), and perk text. An iconic's exclusive trait is looked up in `SPECIAL_TRAITS` by droid name (`exclusiveTrait()`); B2EMO and B1 MERCENARY have none. Iconic portraits are fetched like droid portraits via the `iconic` group in `scripts/portrait-sources.json` (base tier only; B2EMO, D-O, WG-22, B1 MERCENARY and SCOURGE PRIME have no art on gonk.tools yet and fall back to initials).
- **Droid Traits** (`TRAITS`, `SPECIAL_TRAITS`): traits are rolled per droid with a Trait Scanner; unlocking costs 3× the droid's blueprint price, the first reroll costs the blueprint price in credits, and each later reroll costs 25% more. `TRAITS` holds the 11 leveled traits with values per trait rarity (Default/Gold/Diamond/Rainbow) and the slot they apply to (working Worker/Astromech, Companion, or Fusion); `SPECIAL_TRAITS` holds fixed-effect traits, including each iconic's exclusive trait keyed by that droid's name in `slot`.

**Important distinction**: droid "class" (Common/Rare/Epic/Legendary/Mythic) used here is a *different* axis from `rarity` (base/gold/…/kyber) used in `droid_tycoon_requirements` and the droid list. Class is not a column anywhere in the schema (`droid_tycoon_droids` only has `id`/`name`/`image_url`) — it only exists as a classification inside these static reference tables. Don't assume a missing `class` column needs to be backfilled; the chip tables are intentionally general-purpose reference data, independent of any specific droid.

## Droid portraits

Portraits are **self-hosted** WebP files, one folder per droid and one file per tier: `public/droids/<slug>/<tier>.webp` (slug = droid name lowercased, runs of non-alphanumerics → `-`, e.g. `DRK-1 PROBE` → `drk-1-probe`; tiers `base` … `stellar`). Droids gonk.tools has no art for yet (EG-58 and the fusion droids added in v1.42) have a base portrait only, from droidtycoonhelper.com, and their `image_url` is that single file. There is no Kyber art yet; `portraitUrl()` in `src/utils/portrait.js` serves the Stellar file for Kyber and every Kyber color.

`image_url` in `droid_tycoon_droids` holds either the folder (`/droids/<slug>/`, trailing slash — `portraitUrl()` appends `<tier>.webp`) or a single image URL used for every tier.

All art comes from [gonk.tools](https://gonk.tools/wiki). `npm run fetch-portraits` downloads every tier listed in `scripts/portrait-sources.json` (`droids`, `fusions` and `protocol`: name → image path per tier; a path is on gonk.tools unless it's a full URL) and writes 256px WebP. To add a droid: add its entry to that JSON, run the script, commit the files, then

```sql
UPDATE droid_tycoon_droids SET image_url = '/droids/<slug>/' WHERE name = '<name>';
```

New files need a deploy (push) to go live; the SQL change itself does not — so run the SQL right before pushing, or live cards fall back to initials until the deploy lands. When Kyber portraits appear on gonk.tools, add a `kyber` path per droid and drop the Stellar fallback in `portraitUrl()`.

## Updating game data (new rebirth steps added by Epic)

Add new rows to `supabase/seed.sql` and re-run the affected INSERT block in the Supabase SQL editor. A new cycle also needs `MAX_CYCLE`, `CYCLE_IDENTIFIERS` (and a `CYCLE_TIEBREAKERS` entry if its Rebirth 1 trio repeats another cycle's) in `rarity.js`, plus the cycle CHECK constraint widened. The `ON CONFLICT DO NOTHING` clause makes it safe to re-run the entire seed.

Also update `MAX_STEP` in `src/utils/rarity.js` and add the new cost to `STEP_COSTS`. If the new steps go past the step CHECK constraint (or use a new tier), widen the constraint first — see "Data model". A new tier also needs `RARITY_ORDER`/`RARITY_LABEL`/`RARITY_STYLES` in `rarity.js`, a badge class in `src/index.css`, a shadow in `tailwind.config.js`, and `RARITY_AVATAR` in `DroidCard.jsx`.

## Deployment

Push to main → Vercel builds and deploys automatically.

Set these env vars in the Vercel dashboard (Project → Settings → Environment Variables):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

**Commit per feature as usual, but do not push after every commit.** Vercel's free tier caps monthly deploys, and this project (and sprite-tracker, on the same plan) blew through that cap in under 2 days when every commit auto-deployed. Batch commits locally and push only once a full round of work is ready to ship, then push everything together in one go (multiple commits in that push is fine — each commit should still represent one feature/fix, per normal commit hygiene).

## Releases

Every time a batch is pushed (see the push-batching note above), tag a release and publish notes — this is routine, not something that waits for the user to ask. Use semantic versioning: bump minor for new features, patch for fixes/docs-only batches. Generate notes as a short bullet list from the commits since the last tag (`git log <last-tag>..HEAD --oneline`), grouped by feature/fix, not a raw commit dump. Tagging started at v0.1.0 (2026-07-10); bump from the latest tag (`git describe --tags --abbrev=0`).

```bash
git tag vX.Y.Z
git push origin vX.Y.Z
gh release create vX.Y.Z --title "vX.Y.Z" --notes "..."
```

No in-app release-notes display yet — that's deferred to a future iteration. For now this is purely the tag + GitHub release.

## Future features (planned, not yet built)

### Iconic droid income optimizer
Guidance for when adding "iconic" droids maximizes total income.

- The base has a limited number of droid slots — believed to be **~25** total (needs confirmation).
- Most droids give a flat credits/second income. **Iconic** droids instead give a **percentage of your total income from all other droids** — either **15%** or **25%** per iconic.
- Because iconics are percentage-based, they're weak when your flat-income base is small. After a Super Rebirth wipe you start with only a few slots, so filling too many with iconics *lowers* total income versus flat-income droids. As you add more (and higher-value) flat droids, each iconic's percentage cut grows, so there's a crossover point where an iconic beats the best flat droid you could slot instead.
- Goal: given current slot count and income mix, tell the player when each iconic is worth slotting for maximum income (and how many iconics is optimal).
- Likely requires per-droid income values, which may be hard to source; also needs the confirmed slot count and the list of iconic droids and their percentages.
- Status: concept only. No research done yet (slot count, income values, iconic roster all TBD).
