# Flowio MVP — Design Spec
**Date:** 2026-03-17
**Status:** Approved

---

## Overview

Flowio is an AI-powered Pokemon TCG portfolio builder. The user enters a budget and selects their interests; the app generates a curated portfolio of real Pokemon cards with simulated market prices and card images.

---

## Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS + shadcn/ui components
- **Card Data & Images:** TCGDex API (`https://api.tcgdex.net/v2/en`)
- **Prices:** Deterministic mock prices seeded from card ID + rarity tier (no external price API for MVP)
- **Auth:** None (MVP)
- **Database:** None (MVP) — client-side state + localStorage for saved portfolios
- **Deploy:** Vercel

---

## Design Tokens

| Token | Value |
|---|---|
| Primary | `#e63946` (red) |
| Background | `#faf8f5` (warm off-white) |
| Surface | `#ffffff` |
| Text | `#1a1714` |
| Muted | `#8a8478` |
| Font | DM Sans (body), Space Mono (prices/labels) |

---

## Pages

### 1. Landing Page (`/`)
- Hero: "Your Budget. Your Taste. Your Collection."
- Subtitle: "Tell us what you love and what you can spend — we'll curate your perfect Pokemon card portfolio."
- CTA: "Build My Portfolio →" → `/build`
- 3 feature pills: "Real card data" / "Personalized picks" / "Save your collection"

### 2. Portfolio Builder (`/build`)
Multi-step form with progress bar (3 steps):

**Step 1 — Budget**
- Slider: $25–$1000, step $25
- Large amount display
- Next button

**Step 2 — Interests (multi-select chips)**
Groups:
- Generations: Gen 1 (Kanto), Gen 2 (Johto), Gen 3 (Hoenn), Gen 4 (Sinnoh), Gen 5+
- Card types: Full Art, Illustration Rare, Special Art Rare (includes Alt Art), Vintage Holos
- Fan favorites: Charizard, Eeveelutions, Pikachu, Legendary Birds, Dragon types

**Step 3 — Goal (single select)**
- Beautiful Display
- Long-Term Value
- Complete a Set
- Best of Everything

On submit: Pokeball loading spinner → portfolio generation → push to `/results` with state in URL params.

### 3. Results Page (`/results`)
- Header: "Your Collection Portfolio"
- Summary bar: `SummaryBar` component — Total Cost | Card Count | Budget status (under/over)
- Responsive card grid (2–4 columns)
- Each card: image, name, set, mock price, price trend badge, 1-line reason
- Sticky bottom bar: Save / Share / Regenerate

**Error state:** If the API returns fewer than 3 usable cards (after dedup and price assignment), show an error panel: "Couldn't find enough cards — try different interests or a higher budget" with a Retry button that re-runs the same fetch. No empty grid is ever shown.

**Save behavior:** Saves the current portfolio (card IDs + user params) to `localStorage` under key `flowio_saved`. Shows a success toast: "Portfolio saved!" If localStorage is unavailable, shows a warning toast: "Couldn't save — storage unavailable."

---

## Data Layer

### TCGDex API

Base URL: `https://api.tcgdex.net/v2/en`

**Query syntax** (verified against TCGDex v2 docs):
- Filtering uses `?field=value` (laxist/partial match by default)
- Exact match: `?field=eq:value`
- OR match: `?field=eq:value1|value2`
- Pagination: `?pagination:page=1&pagination:itemsPerPage=100`

Key endpoint examples:
```
GET /cards?name=charizard&pagination:itemsPerPage=100
GET /cards?rarity=eq:Illustration+Rare&pagination:itemsPerPage=100
GET /cards?set.id=eq:swsh3&pagination:itemsPerPage=100
GET /cards?name=eq:eevee|vaporeon|jolteon|flareon|espeon|umbreon|leafeon|glaceon|sylveon
GET /cards/{id}
```

Image URL pattern — append `/high.webp` to the `image` field from the card response:
```
{card.image}/high.webp
```

### Core Types (`lib/types.ts`)

```typescript
interface UserSelections {
  budget: number                        // 25–1000 in steps of 25
  generations: string[]                 // e.g. ['Gen 1 (Kanto)', 'Gen 2 (Johto)']
  cardTypes: string[]                   // e.g. ['Illustration Rare', 'Vintage Holos']
  favorites: string[]                   // e.g. ['Charizard', 'Pikachu']
  goal: 'display' | 'value' | 'complete-set' | 'best'
}

interface PortfolioCard extends TCGDexCard {
  mockPrice: number
  priceTrend: 'up' | 'stable' | 'down'
  reason: string
}

interface Portfolio {
  cards: PortfolioCard[]
  totalCost: number
  budget: number
  selections: UserSelections
}
```

Card response shape (abbreviated):
```typescript
interface TCGDexCard {
  id: string
  localId: string
  name: string
  image: string        // base URL — append /high.webp for full image
  rarity: string       // e.g. "Common", "Rare Holo", "Illustration Rare"
  set: { id: string; name: string }
  types?: string[]
  category: string
}
```

**Rarity normalization:** TCGDex rarity strings may vary across sets (e.g. `"Rare Holo V"`, `"Amazing Rare"`). Normalize to mock price tiers using a mapping function in `lib/mockPrices.ts`. Unknown rarities fall back to the `'Rare'` tier ($2–$20).

**Rarity normalization map:**
```typescript
const RARITY_NORMALIZE: Record<string, string> = {
  'Common': 'Common',
  'Uncommon': 'Uncommon',
  'Rare': 'Rare',
  'Rare Holo': 'Rare Holo',
  'Rare Holo V': 'Rare Holo',
  'Rare Holo VMAX': 'Rare Holo',
  'Rare Holo ex': 'Rare Holo',
  'Rare Ultra': 'Rare Ultra',
  'Illustration Rare': 'Illustration Rare',
  'Special Art Rare': 'Special Art Rare',
  'Amazing Rare': 'Rare Holo',
}
// Default fallback: 'Rare'
```

**API error handling:**
- Each fetch is wrapped in try/catch. A failed individual filter request returns `[]` (empty array) rather than throwing — the algorithm proceeds with whatever cards were successfully fetched from other filters.
- If the total candidate pool after all requests is fewer than 3 cards, the results page shows the error state (see above) rather than a broken grid.
- No retries at the fetch layer — the user can trigger a retry from the error state UI.

### Mock Prices (`lib/mockPrices.ts`)

Deterministic price from card ID hash + rarity tier — same card always returns the same price across renders.

```typescript
const RARITY_RANGES: Record<string, [number, number]> = {
  'Common':              [0.10,   2.00],
  'Uncommon':            [0.50,   5.00],
  'Rare':                [2.00,  20.00],
  'Rare Holo':           [3.00,  30.00],
  'Illustration Rare':  [15.00,  80.00],
  'Special Art Rare':   [30.00, 150.00],
  'Rare Ultra':         [20.00,  80.00],
}
// Unknown rarity fallback: 'Rare' tier
```

Price trend badge: seeded from card ID — "up" / "stable" / "down".

---

## Portfolio Algorithm (`lib/portfolioBuilder.ts`)

### 1. Build query filters

From user selections, build a list of TCGDex query strings:

```typescript
// Generations → filter by known set IDs for that gen range
const GEN_SET_IDS: Record<string, string[]> = {
  'Gen 1 (Kanto)':  ['base1','base2','base3','base4','base5','gym1','gym2'],
  'Gen 2 (Johto)':  ['neo1','neo2','neo3','neo4'],
  'Gen 3 (Hoenn)':  ['ex1','ex2','ex3','ex4','ex5','ex6'],
  'Gen 4 (Sinnoh)': ['dp1','dp2','dp3','dp4','dp5','dp6'],
  'Gen 5+':         ['bw1','bw2','bw3','bw4','bw5','bw6','xy1','sm1','swsh1','sv1'],
}

// Card types → rarity queries
// Note: "Alt Art" is a collector term for Special Art Rare — they map to the same TCGDex rarity.
// The UI chip reads "Special Art Rare (includes Alt Art)" to avoid duplication.
const TYPE_RARITY: Record<string, string> = {
  'Full Art':          'eq:Rare Ultra',
  'Illustration Rare': 'eq:Illustration Rare',
  'Special Art Rare':  'eq:Special Art Rare',
  'Vintage Holos':     'eq:Rare Holo',
}

// Fan favorites → name queries
const FAV_NAMES: Record<string, string> = {
  'Charizard':       'eq:Charizard',
  'Eeveelutions':    'eq:Eevee|Vaporeon|Jolteon|Flareon|Espeon|Umbreon|Leafeon|Glaceon|Sylveon',
  'Pikachu':         'eq:Pikachu',
  'Legendary Birds': 'eq:Articuno|Zapdos|Moltres',
  'Dragon types':    'eq:Dragonite|Salamence|Garchomp|Rayquaza|Dragonair',
}
```

### 2. Fetch cards

Run all active queries in parallel. Each returns up to 100 cards. Deduplicate by `card.id`. Target ~100–200 unique candidates total.

### 3. Assign mock prices

Call `getMockPrice(card.id, card.rarity)` for each candidate.

### 4. Score by goal

```
Display         → score = rarityWeight * 2 (Illustration Rare / Special Art Rare = 10, Rare Holo = 6, Rare = 3, else 1)
Value           → score = rarityWeight (Rare Holo sweet spot = 8, Rare Ultra = 7, Illustration Rare = 6, Common/Uncommon = 1)
Complete a Set  → see below
Best of Everything → score = seeded random weight, balanced across tiers
```

**Complete a Set — edge case handling:**
- Group all candidates by `set.id`
- Qualify a set only if it has ≥ 5 candidate cards
- Pick the set with the most candidates; if no set qualifies (< 5 cards), fall back silently to "Best of Everything" scoring
- Fill the portfolio exclusively from the qualifying set

### 5. Greedy budget fill

```
Sort candidates by score DESC
Add cards greedily until budget is exhausted

Card count targets:
  budget < $50:    target 3–5 cards  (low budget, may only afford a few)
  budget $50–$199: target 6–10 cards
  budget >= $200:  target 10–15 cards

If the candidate pool is exhausted before hitting the minimum target for the
budget tier, include all candidates up to budget — never pad with duplicates.
```

### 6. Attach reason strings

Template strings derived from card attributes and user goal:

```typescript
// `matchedInterest` is the single interest label that most specifically matched
// this card (resolved by priority: favorites > cardTypes > generations).
// If multiple interests matched, pick the highest-priority one for the reason string.
function getReason(card: TCGDexCard, goal: string, matchedInterest: string): string {
  if (matchedInterest === 'Charizard' && goal === 'value')
    return `Top Charizard pick. Strong demand and steady appeal.`
  if (goal === 'display' && ['Illustration Rare','Special Art Rare'].includes(card.rarity))
    return `Stunning ${card.rarity} — a standout display piece from ${card.set.name}.`
  if (goal === 'complete-set')
    return `Completes part of ${card.set.name}. Set completion builds long-term value.`
  // ... etc
  return `${card.rarity} from ${card.set.name}. A solid addition to your collection.`
}
```

---

## State & Routing

User selections serialized as URL query params to `/results`. Interest group membership is preserved with prefixes:

```
/results?budget=200&interests=gen:gen1,type:illustration-rare,fav:charizard&goal=value
```

Prefix schema:
- `gen:` — Generation selections (e.g. `gen:gen1`, `gen:gen2`)
- `type:` — Card type selections (e.g. `type:illustration-rare`, `type:full-art`)
- `fav:` — Fan favorite selections (e.g. `fav:charizard`, `fav:pikachu`)

The results page parses this format to reconstruct the full `UserSelections` object before running the algorithm. The Share button copies the full URL. Regenerate re-runs the algorithm with the same parsed params.

---

## File Structure

```
src/
  app/
    page.tsx                  (landing)
    build/
      page.tsx                (multi-step builder)
    results/
      page.tsx                (portfolio results)
    layout.tsx
    globals.css
  components/
    LandingHero.tsx
    BudgetSlider.tsx
    InterestPicker.tsx
    GoalSelector.tsx
    SummaryBar.tsx
    PortfolioGrid.tsx
    CardItem.tsx
    LoadingSpinner.tsx
    ProgressBar.tsx
  lib/
    tcgdexApi.ts              (TCGDex fetch functions)
    mockPrices.ts             (deterministic price generation + rarity normalization)
    portfolioBuilder.ts       (scoring + selection algorithm)
    types.ts                  (TypeScript interfaces)
```

---

## Known Gaps (Accepted for MVP)

- **Gen 5+ set coverage:** The `GEN_SET_IDS` list for Gen 5+ is representative but not exhaustive (XY, Sun & Moon, Sword & Shield, and Scarlet & Violet each have 10+ sets). The pool will be narrower than the label implies. Expand in a follow-up pass.
- **`getReason` interest resolution:** When a card matches multiple user interests (e.g. both "Charizard" and "Gen 1"), the reason string uses the highest-priority match (favorites > cardTypes > generations). Edge cases may produce generic fallback strings.

---

## Out of Scope (MVP)

- Auth / user accounts
- Real price data
- Price history charts
- Card scanner
- Multi-TCG support
- Supabase / Clerk

---

## Priority Build Order

1. Landing page + CTA
2. Budget slider step
3. Interest picker step
4. Goal selector step
5. TCGDex API integration (`tcgdexApi.ts`)
6. Mock price generation (`mockPrices.ts`)
7. Portfolio algorithm (`portfolioBuilder.ts`)
8. Results grid with card images + SummaryBar
9. Error state UI
10. Loading animation (Pokeball spinner)
11. Save to localStorage / Share URL / Regenerate
12. Responsive polish
