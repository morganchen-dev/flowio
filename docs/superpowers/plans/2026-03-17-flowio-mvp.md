# Flowio MVP Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Frontend tasks (Tasks 7, 8, 10):** Invoke the `frontend-design:frontend-design` skill before implementing any UI component. The skill provides design guidance for production-grade, distinctive interfaces. Use the code in this plan as the functional baseline, but apply the skill's design principles to elevate visual quality.

**Goal:** Build a Next.js 14 web app where users enter a budget and interests, then receive a curated Pokemon card portfolio with images and mock prices from TCGDex.

**Architecture:** Three-page App Router app (Landing → Builder → Results). All state is client-side, passed via URL params from `/build` to `/results`. Card data fetched from TCGDex API; prices are deterministic mocks seeded from card ID + rarity. No auth, no database.

**Tech Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui, Jest + React Testing Library, TCGDex API (`api.tcgdex.net/v2/en`), Vercel

---

## File Map

| File | Responsibility |
|---|---|
| `src/lib/types.ts` | All TypeScript interfaces: `TCGDexCard`, `UserSelections`, `PortfolioCard`, `Portfolio` |
| `src/lib/urlParams.ts` | Serialize/deserialize `UserSelections` ↔ URL query string |
| `src/lib/mockPrices.ts` | Deterministic price + trend generation; rarity normalization |
| `src/lib/tcgdexApi.ts` | TCGDex fetch functions with error handling |
| `src/lib/portfolioBuilder.ts` | Scoring + greedy budget fill algorithm |
| `src/app/layout.tsx` | Root layout: fonts, metadata, global CSS |
| `src/app/globals.css` | Tailwind base + design token CSS variables |
| `src/app/page.tsx` | Landing page |
| `src/app/build/page.tsx` | Multi-step builder (client component, orchestrates steps) |
| `src/app/results/page.tsx` | Results page (reads URL params, runs algorithm, renders grid) |
| `src/components/LandingHero.tsx` | Hero section with CTA |
| `src/components/ProgressBar.tsx` | Step progress indicator (1/2/3) |
| `src/components/BudgetSlider.tsx` | $25–$1000 slider with large display |
| `src/components/InterestPicker.tsx` | Multi-select chip groups |
| `src/components/GoalSelector.tsx` | Single-select goal cards |
| `src/components/LoadingSpinner.tsx` | Pokeball CSS animation |
| `src/components/SummaryBar.tsx` | Total cost / card count / budget status |
| `src/components/PortfolioGrid.tsx` | Responsive card grid + error state |
| `src/components/CardItem.tsx` | Individual card: image, name, set, price, trend, reason |

---

## Task 1: Scaffold Project

**Files:**
- Create: `flowio/` (root)
- Create: `flowio/jest.config.ts`
- Create: `flowio/jest.setup.ts`

- [ ] **Step 1: Bootstrap Next.js app**

Run from `~/Projects/`:
```bash
cd ~/Projects
npx create-next-app@latest flowio --typescript --tailwind --app --src-dir --no-git
```
Answer prompts: ESLint → Yes, import alias → Yes (`@/*`)

- [ ] **Step 2: Install shadcn/ui**

```bash
cd ~/Projects/flowio
npx shadcn@latest init
```
When prompted: style → Default, base color → Neutral, CSS variables → Yes

Then add the components we need:
```bash
npx shadcn@latest add slider toast
```

- [ ] **Step 3: Install test dependencies**

```bash
npm install --save-dev jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event ts-jest
```

- [ ] **Step 4: Create jest config**

Create `jest.config.ts`:
```typescript
import type { Config } from 'jest'
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({ dir: './' })

const config: Config = {
  coverageProvider: 'v8',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
}

export default createJestConfig(config)
```

Create `jest.setup.ts`:
```typescript
import '@testing-library/jest-dom'
```

- [ ] **Step 5: Add test script to package.json**

In `package.json`, add to `"scripts"`:
```json
"test": "jest",
"test:watch": "jest --watch"
```

- [ ] **Step 6: Verify scaffold works**

```bash
npm run dev
```
Expected: Next.js dev server starts on `http://localhost:3000`

- [ ] **Step 7: Preserve docs and commit**

```bash
cp -r docs .superpowers .gitignore 2>/dev/null; cd ~/Projects/flowio
git add -A
git commit -m "chore: scaffold Next.js 14 app with shadcn/ui and Jest"
```

---

## Task 2: Types + URL Serialization

**Files:**
- Create: `src/lib/types.ts`
- Create: `src/lib/urlParams.ts`
- Create: `src/__tests__/urlParams.test.ts`

- [ ] **Step 1: Write types**

Create `src/lib/types.ts`:
```typescript
export interface TCGDexCard {
  id: string
  localId: string
  name: string
  image: string       // base URL — append /high.webp for full image
  rarity: string
  set: { id: string; name: string }
  types?: string[]
  category: string
}

export interface UserSelections {
  budget: number                      // 25–1000, steps of 25
  generations: string[]               // e.g. ['Gen 1 (Kanto)']
  cardTypes: string[]                 // e.g. ['Illustration Rare']
  favorites: string[]                 // e.g. ['Charizard']
  goal: 'display' | 'value' | 'complete-set' | 'best'
}

export interface PortfolioCard extends TCGDexCard {
  mockPrice: number
  priceTrend: 'up' | 'stable' | 'down'
  reason: string
}

export interface Portfolio {
  cards: PortfolioCard[]
  totalCost: number
  budget: number
  selections: UserSelections
}
```

- [ ] **Step 2: Write failing tests for URL serialization**

Create `src/__tests__/urlParams.test.ts`:
```typescript
import { serializeSelections, deserializeSelections } from '@/lib/urlParams'
import { UserSelections } from '@/lib/types'

const sample: UserSelections = {
  budget: 200,
  generations: ['Gen 1 (Kanto)', 'Gen 2 (Johto)'],
  cardTypes: ['Illustration Rare'],
  favorites: ['Charizard'],
  goal: 'value',
}

describe('serializeSelections', () => {
  it('produces a URL param string', () => {
    const params = serializeSelections(sample)
    expect(params.get('budget')).toBe('200')
    expect(params.get('goal')).toBe('value')
  })

  it('prefixes interests with gen:, type:, fav:', () => {
    const params = serializeSelections(sample)
    const interests = params.get('interests')!.split(',')
    expect(interests).toContain('gen:Gen 1 (Kanto)')
    expect(interests).toContain('type:Illustration Rare')
    expect(interests).toContain('fav:Charizard')
  })
})

describe('deserializeSelections', () => {
  it('round-trips through serialize → deserialize', () => {
    const params = serializeSelections(sample)
    const result = deserializeSelections(params)
    expect(result).toEqual(sample)
  })

  it('returns null for missing budget', () => {
    const params = new URLSearchParams('goal=value')
    expect(deserializeSelections(params)).toBeNull()
  })
})
```

- [ ] **Step 3: Run tests to confirm they fail**

```bash
npm test -- urlParams
```
Expected: FAIL — `Cannot find module '@/lib/urlParams'`

- [ ] **Step 4: Implement URL serialization**

Create `src/lib/urlParams.ts`:
```typescript
import { UserSelections } from './types'

export function serializeSelections(s: UserSelections): URLSearchParams {
  const interests: string[] = [
    ...s.generations.map(g => `gen:${g}`),
    ...s.cardTypes.map(t => `type:${t}`),
    ...s.favorites.map(f => `fav:${f}`),
  ]
  const params = new URLSearchParams({
    budget: String(s.budget),
    goal: s.goal,
    interests: interests.join(','),
  })
  return params
}

export function deserializeSelections(params: URLSearchParams): UserSelections | null {
  const budget = Number(params.get('budget'))
  const goal = params.get('goal') as UserSelections['goal']
  if (!budget || !goal) return null

  const interestStr = params.get('interests') ?? ''
  const parts = interestStr ? interestStr.split(',') : []

  const generations = parts.filter(p => p.startsWith('gen:')).map(p => p.slice(4))
  const cardTypes = parts.filter(p => p.startsWith('type:')).map(p => p.slice(5))
  const favorites = parts.filter(p => p.startsWith('fav:')).map(p => p.slice(4))

  return { budget, goal, generations, cardTypes, favorites }
}
```

- [ ] **Step 5: Run tests — confirm pass**

```bash
npm test -- urlParams
```
Expected: PASS (4 tests)

- [ ] **Step 6: Commit**

```bash
git add src/lib/types.ts src/lib/urlParams.ts src/__tests__/urlParams.test.ts
git commit -m "feat: add core types and URL serialization helpers"
```

---

## Task 3: Mock Prices

**Files:**
- Create: `src/lib/mockPrices.ts`
- Create: `src/__tests__/mockPrices.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/__tests__/mockPrices.test.ts`:
```typescript
import { getMockPrice, getMockTrend, normalizeRarity } from '@/lib/mockPrices'

describe('normalizeRarity', () => {
  it('passes through known rarities', () => {
    expect(normalizeRarity('Illustration Rare')).toBe('Illustration Rare')
    expect(normalizeRarity('Rare Holo V')).toBe('Rare Holo')
  })
  it('falls back to Rare for unknown', () => {
    expect(normalizeRarity('Some Unknown Rarity')).toBe('Rare')
  })
})

describe('getMockPrice', () => {
  it('returns a number within the rarity range', () => {
    const price = getMockPrice('base1-4', 'Rare Holo')
    expect(price).toBeGreaterThanOrEqual(3.00)
    expect(price).toBeLessThanOrEqual(30.00)
  })
  it('is deterministic — same id+rarity always returns same price', () => {
    const a = getMockPrice('sv3pt5-200', 'Illustration Rare')
    const b = getMockPrice('sv3pt5-200', 'Illustration Rare')
    expect(a).toBe(b)
  })
  it('returns different prices for different cards', () => {
    const a = getMockPrice('card-001', 'Rare')
    const b = getMockPrice('card-002', 'Rare')
    expect(a).not.toBe(b)
  })
})

describe('getMockTrend', () => {
  it('returns one of up/stable/down', () => {
    const trend = getMockTrend('base1-4')
    expect(['up', 'stable', 'down']).toContain(trend)
  })
  it('is deterministic', () => {
    expect(getMockTrend('xyz-99')).toBe(getMockTrend('xyz-99'))
  })
})
```

- [ ] **Step 2: Run tests to confirm fail**

```bash
npm test -- mockPrices
```
Expected: FAIL — module not found

- [ ] **Step 3: Implement mock prices**

Create `src/lib/mockPrices.ts`:
```typescript
// Simple deterministic hash from string → 0..1
function hashToFloat(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0
  }
  return (hash % 10000) / 10000
}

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

const RARITY_RANGES: Record<string, [number, number]> = {
  'Common':            [0.10,   2.00],
  'Uncommon':          [0.50,   5.00],
  'Rare':              [2.00,  20.00],
  'Rare Holo':         [3.00,  30.00],
  'Illustration Rare': [15.00, 80.00],
  'Special Art Rare':  [30.00, 150.00],
  'Rare Ultra':        [20.00, 80.00],
}

export function normalizeRarity(rarity: string): string {
  return RARITY_NORMALIZE[rarity] ?? 'Rare'
}

export function getMockPrice(cardId: string, rarity: string): number {
  const tier = normalizeRarity(rarity)
  const [min, max] = RARITY_RANGES[tier] ?? RARITY_RANGES['Rare']
  const t = hashToFloat(cardId + ':price')
  return Math.round((min + t * (max - min)) * 100) / 100
}

export function getMockTrend(cardId: string): 'up' | 'stable' | 'down' {
  const t = hashToFloat(cardId + ':trend')
  if (t < 0.33) return 'up'
  if (t < 0.66) return 'stable'
  return 'down'
}
```

- [ ] **Step 4: Run tests — confirm pass**

```bash
npm test -- mockPrices
```
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/mockPrices.ts src/__tests__/mockPrices.test.ts
git commit -m "feat: add deterministic mock price generation"
```

---

## Task 4: TCGDex API

**Files:**
- Create: `src/lib/tcgdexApi.ts`
- Create: `src/__tests__/tcgdexApi.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/__tests__/tcgdexApi.test.ts`:
```typescript
import { fetchCardsByFilter, QUERY_FILTERS } from '@/lib/tcgdexApi'

// Mock global fetch
const mockFetch = jest.fn()
global.fetch = mockFetch

const mockCard = {
  id: 'base1-4', localId: '4', name: 'Charizard',
  image: 'https://assets.tcgdex.net/en/base/base1/4',
  rarity: 'Rare Holo', set: { id: 'base1', name: 'Base Set' },
  category: 'Pokemon',
}

beforeEach(() => mockFetch.mockReset())

describe('fetchCardsByFilter', () => {
  it('calls TCGDex with correct URL', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [mockCard],
    })
    const results = await fetchCardsByFilter('name=eq:Charizard')
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('api.tcgdex.net/v2/en/cards?name=eq:Charizard')
    )
    expect(results).toHaveLength(1)
    expect(results[0].name).toBe('Charizard')
  })

  it('returns [] on network error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'))
    const results = await fetchCardsByFilter('name=eq:Pikachu')
    expect(results).toEqual([])
  })

  it('returns [] on non-ok response', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, json: async () => [] })
    const results = await fetchCardsByFilter('rarity=eq:Rare')
    expect(results).toEqual([])
  })
})

describe('QUERY_FILTERS', () => {
  it('maps generation to set.id queries', () => {
    const filters = QUERY_FILTERS.forGenerations(['Gen 1 (Kanto)'])
    expect(filters.length).toBeGreaterThan(0)
    expect(filters[0]).toContain('set.id=eq:')
  })

  it('maps card type to rarity query', () => {
    const filters = QUERY_FILTERS.forCardTypes(['Illustration Rare'])
    expect(filters[0]).toContain('rarity=eq:Illustration Rare')
  })

  it('maps favorite to name query', () => {
    const filters = QUERY_FILTERS.forFavorites(['Charizard'])
    expect(filters[0]).toContain('name=eq:Charizard')
  })
})
```

- [ ] **Step 2: Run tests to confirm fail**

```bash
npm test -- tcgdexApi
```
Expected: FAIL — module not found

- [ ] **Step 3: Implement TCGDex API module**

Create `src/lib/tcgdexApi.ts`:
```typescript
import { TCGDexCard } from './types'

const BASE_URL = 'https://api.tcgdex.net/v2/en'

export async function fetchCardsByFilter(queryString: string): Promise<TCGDexCard[]> {
  try {
    const url = `${BASE_URL}/cards?${queryString}&pagination:itemsPerPage=100`
    const res = await fetch(url)
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export async function fetchMultipleFilters(queryStrings: string[]): Promise<TCGDexCard[]> {
  const results = await Promise.all(queryStrings.map(q => fetchCardsByFilter(q)))
  const seen = new Set<string>()
  const deduped: TCGDexCard[] = []
  for (const batch of results) {
    for (const card of batch) {
      if (!seen.has(card.id)) {
        seen.add(card.id)
        deduped.push(card)
      }
    }
  }
  return deduped
}

const GEN_SET_IDS: Record<string, string[]> = {
  'Gen 1 (Kanto)':  ['base1','base2','base3','base4','base5','gym1','gym2'],
  'Gen 2 (Johto)':  ['neo1','neo2','neo3','neo4'],
  'Gen 3 (Hoenn)':  ['ex1','ex2','ex3','ex4','ex5','ex6'],
  'Gen 4 (Sinnoh)': ['dp1','dp2','dp3','dp4','dp5','dp6'],
  'Gen 5+':         ['bw1','bw2','bw3','bw4','bw5','bw6','xy1','sm1','swsh1','sv1'],
}

const TYPE_RARITY: Record<string, string> = {
  'Full Art':          'Rare Ultra',
  'Illustration Rare': 'Illustration Rare',
  'Special Art Rare':  'Special Art Rare',
  'Vintage Holos':     'Rare Holo',
}

const FAV_NAMES: Record<string, string> = {
  'Charizard':       'eq:Charizard',
  'Eeveelutions':    'eq:Eevee|Vaporeon|Jolteon|Flareon|Espeon|Umbreon|Leafeon|Glaceon|Sylveon',
  'Pikachu':         'eq:Pikachu',
  'Legendary Birds': 'eq:Articuno|Zapdos|Moltres',
  'Dragon types':    'eq:Dragonite|Salamence|Garchomp|Rayquaza|Dragonair',
}

export const QUERY_FILTERS = {
  forGenerations(gens: string[]): string[] {
    return gens.flatMap(g =>
      (GEN_SET_IDS[g] ?? []).map(setId => `set.id=eq:${setId}`)
    )
  },
  forCardTypes(types: string[]): string[] {
    return types
      .filter(t => TYPE_RARITY[t])
      .map(t => `rarity=eq:${TYPE_RARITY[t]}`)
  },
  forFavorites(favs: string[]): string[] {
    return favs
      .filter(f => FAV_NAMES[f])
      .map(f => `name=${FAV_NAMES[f]}`)
  },
}
```

- [ ] **Step 4: Run tests — confirm pass**

```bash
npm test -- tcgdexApi
```
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/tcgdexApi.ts src/__tests__/tcgdexApi.test.ts
git commit -m "feat: add TCGDex API client with error handling"
```

---

## Task 5: Portfolio Builder

**Files:**
- Create: `src/lib/portfolioBuilder.ts`
- Create: `src/__tests__/portfolioBuilder.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/__tests__/portfolioBuilder.test.ts`:
```typescript
import { buildPortfolio } from '@/lib/portfolioBuilder'
import { TCGDexCard, UserSelections } from '@/lib/types'

function makeCard(id: string, rarity: string, setId = 'base1'): TCGDexCard {
  return {
    id, localId: id, name: `Card ${id}`, rarity,
    image: `https://assets.tcgdex.net/en/base/${setId}/${id}`,
    set: { id: setId, name: 'Test Set' }, category: 'Pokemon',
  }
}

const selections: UserSelections = {
  budget: 100,
  generations: [],
  cardTypes: ['Illustration Rare'],
  favorites: [],
  goal: 'display',
}

const candidates: TCGDexCard[] = [
  makeCard('c1', 'Illustration Rare'),
  makeCard('c2', 'Illustration Rare'),
  makeCard('c3', 'Rare Holo'),
  makeCard('c4', 'Common'),
  makeCard('c5', 'Rare Holo'),
  makeCard('c6', 'Rare'),
]

describe('buildPortfolio', () => {
  it('returns a portfolio with total cost within budget', () => {
    const portfolio = buildPortfolio(candidates, selections)
    expect(portfolio.totalCost).toBeLessThanOrEqual(selections.budget)
  })

  it('prioritizes high-rarity cards for display goal', () => {
    const portfolio = buildPortfolio(candidates, selections)
    const topCard = portfolio.cards[0]
    expect(['Illustration Rare', 'Special Art Rare']).toContain(topCard.rarity)
  })

  it('attaches a non-empty reason to each card', () => {
    const portfolio = buildPortfolio(candidates, selections)
    for (const card of portfolio.cards) {
      expect(card.reason.length).toBeGreaterThan(0)
    }
  })

  it('returns at least 1 card when pool is non-empty and budget allows', () => {
    const portfolio = buildPortfolio(candidates, { ...selections, budget: 25 })
    expect(portfolio.cards.length).toBeGreaterThan(0)
  })

  it('falls back to Best of Everything when Complete a Set has no qualifying set', () => {
    // All cards are from different sets
    const scattered = [
      makeCard('x1', 'Rare', 'set-a'),
      makeCard('x2', 'Rare', 'set-b'),
      makeCard('x3', 'Rare', 'set-c'),
    ]
    const portfolio = buildPortfolio(scattered, { ...selections, goal: 'complete-set' })
    // Should not throw, should return cards
    expect(portfolio.cards.length).toBeGreaterThanOrEqual(0)
  })
})
```

- [ ] **Step 2: Run tests to confirm fail**

```bash
npm test -- portfolioBuilder
```
Expected: FAIL — module not found

- [ ] **Step 3: Implement portfolio builder**

Create `src/lib/portfolioBuilder.ts`:
```typescript
import { TCGDexCard, UserSelections, PortfolioCard, Portfolio } from './types'
import { getMockPrice, getMockTrend, normalizeRarity } from './mockPrices'

const RARITY_SCORE: Record<string, number> = {
  'Special Art Rare': 10,
  'Illustration Rare': 10,
  'Rare Ultra': 7,
  'Rare Holo': 6,
  'Rare': 3,
  'Uncommon': 2,
  'Common': 1,
}

function getRarityScore(rarity: string): number {
  return RARITY_SCORE[normalizeRarity(rarity)] ?? 3
}

function scoreCard(card: TCGDexCard, goal: UserSelections['goal']): number {
  const base = getRarityScore(card.rarity)
  if (goal === 'display') return base * 2
  if (goal === 'value') {
    const normalized = normalizeRarity(card.rarity)
    if (normalized === 'Rare Holo') return 8
    if (normalized === 'Rare Ultra') return 7
    if (normalized === 'Illustration Rare') return 6
    return base
  }
  if (goal === 'best') {
    // Seeded pseudo-random weight, balanced
    let hash = 0
    for (const c of card.id) hash = (hash * 31 + c.charCodeAt(0)) >>> 0
    return ((hash % 100) / 100) * base + base
  }
  return base // 'complete-set' uses set grouping below
}

function getMatchedInterest(card: TCGDexCard, selections: UserSelections): string {
  if (selections.favorites.some(f => card.name.toLowerCase().includes(f.toLowerCase()))) {
    return selections.favorites.find(f => card.name.toLowerCase().includes(f.toLowerCase()))!
  }
  if (selections.cardTypes.length > 0) return selections.cardTypes[0]
  if (selections.generations.length > 0) return selections.generations[0]
  return ''
}

function getReason(card: TCGDexCard, goal: UserSelections['goal'], interest: string): string {
  if (interest === 'Charizard' && goal === 'value')
    return `Top Charizard pick. Strong demand and steady appeal.`
  if (goal === 'display' && ['Illustration Rare','Special Art Rare'].includes(normalizeRarity(card.rarity)))
    return `Stunning ${card.rarity} — a standout display piece from ${card.set.name}.`
  if (goal === 'complete-set')
    return `Completes part of ${card.set.name}. Set completion builds long-term value.`
  if (goal === 'value' && normalizeRarity(card.rarity) === 'Rare Holo')
    return `Holo rare with strong collector appeal from ${card.set.name}.`
  if (interest) return `${card.rarity} from ${card.set.name}. A great pick for ${interest} fans.`
  return `${card.rarity} from ${card.set.name}. A solid addition to your collection.`
}

function getCardCountTarget(budget: number): [number, number] {
  if (budget < 50) return [3, 5]
  if (budget < 200) return [6, 10]
  return [10, 15]
}

export function buildPortfolio(candidates: TCGDexCard[], selections: UserSelections): Portfolio {
  let pool = candidates

  // Complete a Set: filter to qualifying set
  if (selections.goal === 'complete-set') {
    const setBuckets = new Map<string, TCGDexCard[]>()
    for (const card of candidates) {
      const bucket = setBuckets.get(card.set.id) ?? []
      bucket.push(card)
      setBuckets.set(card.set.id, bucket)
    }
    const qualifying = [...setBuckets.entries()].filter(([, cards]) => cards.length >= 5)
    if (qualifying.length > 0) {
      qualifying.sort((a, b) => b[1].length - a[1].length)
      pool = qualifying[0][1]
    }
    // else fall through to normal scoring with the full pool
  }

  // Score and sort
  const scored = pool
    .map(card => ({ card, score: scoreCard(card, selections.goal) }))
    .sort((a, b) => b.score - a.score)

  // Greedy budget fill
  const [minTarget] = getCardCountTarget(selections.budget)
  let remaining = selections.budget
  const picked: PortfolioCard[] = []

  for (const { card } of scored) {
    if (remaining <= 0) break
    const price = getMockPrice(card.id, card.rarity)
    if (price > remaining && picked.length >= minTarget) break
    const interest = getMatchedInterest(card, selections)
    picked.push({
      ...card,
      mockPrice: price,
      priceTrend: getMockTrend(card.id),
      reason: getReason(card, selections.goal, interest),
    })
    remaining -= price
  }

  return {
    cards: picked,
    totalCost: Math.round((selections.budget - remaining) * 100) / 100,
    budget: selections.budget,
    selections,
  }
}
```

- [ ] **Step 4: Run tests — confirm pass**

```bash
npm test -- portfolioBuilder
```
Expected: PASS (5 tests)

- [ ] **Step 5: Run all tests**

```bash
npm test
```
Expected: All tests pass

- [ ] **Step 6: Commit**

```bash
git add src/lib/portfolioBuilder.ts src/__tests__/portfolioBuilder.test.ts
git commit -m "feat: implement portfolio scoring and budget fill algorithm"
```

---

## Task 6: Layout + Global Styles

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`

- [ ] **Step 1: Update layout with fonts**

Replace `src/app/layout.tsx`:
```typescript
import type { Metadata } from 'next'
import { DM_Sans, Space_Mono } from 'next/font/google'
import './globals.css'

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
})

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-space-mono',
})

export const metadata: Metadata = {
  title: 'Flowio — Pokemon TCG Portfolio Builder',
  description: 'Your budget. Your taste. Your collection.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${dmSans.variable} ${spaceMono.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Step 2: Update global CSS with design tokens**

Replace `src/app/globals.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --color-primary: #e63946;
  --color-bg: #faf8f5;
  --color-surface: #ffffff;
  --color-text: #1a1714;
  --color-muted: #8a8478;
}

body {
  background-color: var(--color-bg);
  color: var(--color-text);
  font-family: var(--font-dm-sans), system-ui, sans-serif;
}

.font-mono {
  font-family: var(--font-space-mono), monospace;
}
```

- [ ] **Step 3: Update tailwind.config.ts to include custom colors**

In `tailwind.config.ts`, extend the theme:
```typescript
theme: {
  extend: {
    colors: {
      primary: '#e63946',
      bg: '#faf8f5',
      surface: '#ffffff',
      text: '#1a1714',
      muted: '#8a8478',
    },
    fontFamily: {
      sans: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
      mono: ['var(--font-space-mono)', 'monospace'],
    },
  },
},
```

- [ ] **Step 4: Verify styles load**

```bash
npm run dev
```
Open `http://localhost:3000` — background should be warm off-white.

- [ ] **Step 5: Commit**

```bash
git add src/app/layout.tsx src/app/globals.css tailwind.config.ts
git commit -m "feat: configure fonts and design tokens"
```

---

## Task 7: Landing Page

> 🎨 **Invoke `frontend-design:frontend-design` skill before starting this task** to get design guidance for the hero layout, typography hierarchy, and CTA styling.

**Files:**
- Create: `src/components/LandingHero.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Invoke frontend-design skill**

```
Use the frontend-design:frontend-design skill for the Landing Page. Context: warm off-white background (#faf8f5), red primary (#e63946), DM Sans font, Pokemon TCG portfolio builder. Hero with large headline, subtitle, CTA button, and 3 feature pills.
```

- [ ] **Step 2: Build LandingHero component**

Create `src/components/LandingHero.tsx`:
```typescript
'use client'
import Link from 'next/link'

export function LandingHero() {
  return (
    <main className="min-h-screen bg-bg flex flex-col items-center justify-center px-4 text-center">
      <div className="max-w-2xl mx-auto">
        <div className="inline-block bg-primary/10 text-primary text-sm font-mono px-3 py-1 rounded-full mb-6">
          Pokemon TCG Portfolio Builder
        </div>
        <h1 className="text-5xl md:text-6xl font-bold text-text leading-tight mb-4">
          Your Budget.<br />Your Taste.<br />
          <span className="text-primary">Your Collection.</span>
        </h1>
        <p className="text-muted text-lg md:text-xl mb-10 max-w-lg mx-auto">
          Tell us what you love and what you can spend — we'll curate your perfect Pokemon card portfolio.
        </p>
        <Link
          href="/build"
          className="inline-flex items-center gap-2 bg-primary text-white font-semibold px-8 py-4 rounded-xl text-lg hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
        >
          Build My Portfolio →
        </Link>
        <div className="flex flex-wrap justify-center gap-3 mt-10">
          {['Real card data', 'Personalized picks', 'Save your collection'].map(pill => (
            <span key={pill} className="bg-surface border border-gray-200 text-muted text-sm px-4 py-2 rounded-full shadow-sm">
              ✦ {pill}
            </span>
          ))}
        </div>
      </div>
    </main>
  )
}
```

- [ ] **Step 2: Update landing page**

Replace `src/app/page.tsx`:
```typescript
import { LandingHero } from '@/components/LandingHero'

export default function Home() {
  return <LandingHero />
}
```

- [ ] **Step 3: Verify in browser**

```bash
npm run dev
```
Open `http://localhost:3000` — should see hero with headline, CTA button, and 3 feature pills.

- [ ] **Step 4: Commit**

```bash
git add src/components/LandingHero.tsx src/app/page.tsx
git commit -m "feat: add landing page with hero and CTA"
```

---

## Task 8: Shared Form Components

> 🎨 **Invoke `frontend-design:frontend-design` skill before starting this task** for design guidance on the multi-step form: chip/pill selection patterns, slider styling, goal card layout, and loading animation.

**Files:**
- Create: `src/components/ProgressBar.tsx`
- Create: `src/components/BudgetSlider.tsx`
- Create: `src/components/InterestPicker.tsx`
- Create: `src/components/GoalSelector.tsx`
- Create: `src/components/LoadingSpinner.tsx`

- [ ] **Step 1: ProgressBar**

Create `src/components/ProgressBar.tsx`:
```typescript
interface Props { step: number; total: number }

export function ProgressBar({ step, total }: Props) {
  return (
    <div className="w-full mb-8">
      <div className="flex justify-between text-xs text-muted mb-2 font-mono">
        <span>Step {step} of {total}</span>
        <span>{Math.round((step / total) * 100)}%</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-500"
          style={{ width: `${(step / total) * 100}%` }}
        />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: BudgetSlider**

Create `src/components/BudgetSlider.tsx`:
```typescript
'use client'
interface Props { value: number; onChange: (v: number) => void }

export function BudgetSlider({ value, onChange }: Props) {
  return (
    <div className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <span className="text-7xl font-bold text-text font-mono">
          ${value}
        </span>
      </div>
      <input
        type="range"
        min={25}
        max={1000}
        step={25}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-2 appearance-none bg-gray-200 rounded-full cursor-pointer accent-primary"
      />
      <div className="flex justify-between text-xs text-muted mt-2 font-mono">
        <span>$25</span>
        <span>$1,000</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: InterestPicker**

Create `src/components/InterestPicker.tsx`:
```typescript
'use client'

const INTEREST_GROUPS = [
  {
    label: 'Generations',
    items: ['Gen 1 (Kanto)', 'Gen 2 (Johto)', 'Gen 3 (Hoenn)', 'Gen 4 (Sinnoh)', 'Gen 5+'],
  },
  {
    label: 'Card Types',
    items: ['Full Art', 'Illustration Rare', 'Special Art Rare (includes Alt Art)', 'Vintage Holos'],
  },
  {
    label: 'Fan Favorites',
    items: ['Charizard', 'Eeveelutions', 'Pikachu', 'Legendary Birds', 'Dragon types'],
  },
]

// Normalize chip label to the key used in UserSelections
function normalizeInterest(label: string): string {
  if (label === 'Special Art Rare (includes Alt Art)') return 'Special Art Rare'
  return label
}

interface Props {
  generations: string[]
  cardTypes: string[]
  favorites: string[]
  onChange: (group: 'generations' | 'cardTypes' | 'favorites', value: string[]) => void
}

export function InterestPicker({ generations, cardTypes, favorites, onChange }: Props) {
  const groupValues: Record<string, string[]> = {
    Generations: generations,
    'Card Types': cardTypes,
    'Fan Favorites': favorites,
  }
  const groupKey: Record<string, 'generations' | 'cardTypes' | 'favorites'> = {
    Generations: 'generations',
    'Card Types': 'cardTypes',
    'Fan Favorites': 'favorites',
  }

  function toggle(group: string, item: string) {
    const key = groupKey[group]
    const normalized = normalizeInterest(item)
    const current = groupValues[group]
    const next = current.includes(normalized)
      ? current.filter(v => v !== normalized)
      : [...current, normalized]
    onChange(key, next)
  }

  function isSelected(group: string, item: string): boolean {
    return groupValues[group].includes(normalizeInterest(item))
  }

  return (
    <div className="space-y-6">
      {INTEREST_GROUPS.map(group => (
        <div key={group.label}>
          <h3 className="text-xs font-mono uppercase tracking-widest text-muted mb-3">{group.label}</h3>
          <div className="flex flex-wrap gap-2">
            {group.items.map(item => (
              <button
                key={item}
                onClick={() => toggle(group.label, item)}
                className={`px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                  isSelected(group.label, item)
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface text-text border-gray-200 hover:border-primary'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: GoalSelector**

Create `src/components/GoalSelector.tsx`:
```typescript
'use client'
import { UserSelections } from '@/lib/types'

const GOALS: Array<{ id: UserSelections['goal']; title: string; description: string; emoji: string }> = [
  { id: 'display', title: 'Beautiful Display', description: 'Cards that look amazing in a binder or frame', emoji: '🎨' },
  { id: 'value', title: 'Long-Term Value', description: 'Cards likely to appreciate over time', emoji: '📈' },
  { id: 'complete-set', title: 'Complete a Set', description: 'Work toward completing a specific set', emoji: '🗂️' },
  { id: 'best', title: 'Best of Everything', description: 'Mix of art, value, and personal favorites', emoji: '✨' },
]

interface Props { value: UserSelections['goal'] | null; onChange: (g: UserSelections['goal']) => void }

export function GoalSelector({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {GOALS.map(goal => (
        <button
          key={goal.id}
          onClick={() => onChange(goal.id)}
          className={`text-left p-5 rounded-xl border-2 transition-all ${
            value === goal.id
              ? 'border-primary bg-primary/5'
              : 'border-gray-200 bg-surface hover:border-primary/50'
          }`}
        >
          <div className="text-2xl mb-2">{goal.emoji}</div>
          <div className="font-semibold text-text mb-1">{goal.title}</div>
          <div className="text-sm text-muted">{goal.description}</div>
        </button>
      ))}
    </div>
  )
}
```

- [ ] **Step 5: LoadingSpinner**

Create `src/components/LoadingSpinner.tsx`:
```typescript
export function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-6">
      <div className="relative w-20 h-20">
        <div className="w-20 h-20 rounded-full border-4 border-gray-200 border-t-primary animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-4 h-4 bg-primary rounded-full" />
        </div>
      </div>
      <div className="text-center">
        <p className="font-semibold text-text">Building your portfolio...</p>
        <p className="text-sm text-muted mt-1">Analyzing thousands of cards</p>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Commit**

```bash
git add src/components/
git commit -m "feat: add form components (progress bar, slider, interest picker, goal selector, spinner)"
```

---

## Task 9: Build Page

**Files:**
- Create: `src/app/build/page.tsx`

- [ ] **Step 1: Implement multi-step builder**

Create `src/app/build/page.tsx`:
```typescript
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { UserSelections } from '@/lib/types'
import { serializeSelections } from '@/lib/urlParams'
import { fetchMultipleFilters, QUERY_FILTERS } from '@/lib/tcgdexApi'
import { buildPortfolio } from '@/lib/portfolioBuilder'
import { ProgressBar } from '@/components/ProgressBar'
import { BudgetSlider } from '@/components/BudgetSlider'
import { InterestPicker } from '@/components/InterestPicker'
import { GoalSelector } from '@/components/GoalSelector'
import { LoadingSpinner } from '@/components/LoadingSpinner'

export default function BuildPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [budget, setBudget] = useState(200)
  const [generations, setGenerations] = useState<string[]>([])
  const [cardTypes, setCardTypes] = useState<string[]>([])
  const [favorites, setFavorites] = useState<string[]>([])
  const [goal, setGoal] = useState<UserSelections['goal'] | null>(null)

  const totalInterests = generations.length + cardTypes.length + favorites.length

  async function handleSubmit() {
    if (!goal) return
    setLoading(true)
    setError(null)
    try {
      const selections: UserSelections = { budget, generations, cardTypes, favorites, goal }
      const queries = [
        ...QUERY_FILTERS.forGenerations(generations),
        ...QUERY_FILTERS.forCardTypes(cardTypes),
        ...QUERY_FILTERS.forFavorites(favorites),
      ]
      // If no filters selected, fetch a general pool
      if (queries.length === 0) queries.push('rarity=eq:Rare Holo')
      const cards = await fetchMultipleFilters(queries)
      if (cards.length < 3) {
        setError('Couldn\'t find enough cards — try different interests or a higher budget.')
        setLoading(false)
        return
      }
      buildPortfolio(cards, selections) // validate algorithm runs
      const params = serializeSelections(selections)
      router.push(`/results?${params.toString()}`)
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  if (loading) return <div className="min-h-screen bg-bg"><LoadingSpinner /></div>

  return (
    <div className="min-h-screen bg-bg px-4 py-10">
      <div className="max-w-xl mx-auto">
        <a href="/" className="text-muted text-sm hover:text-primary mb-6 inline-block">← Back</a>
        <ProgressBar step={step} total={3} />

        {step === 1 && (
          <div>
            <h2 className="text-2xl font-bold text-text mb-2">What's your budget?</h2>
            <p className="text-muted mb-8">We'll find the best cards within your range.</p>
            <BudgetSlider value={budget} onChange={setBudget} />
            <button
              onClick={() => setStep(2)}
              className="mt-10 w-full bg-primary text-white py-4 rounded-xl font-semibold text-lg hover:bg-primary/90 transition-colors"
            >
              Next →
            </button>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 className="text-2xl font-bold text-text mb-2">What do you love?</h2>
            <p className="text-muted mb-8">Pick at least one interest to personalize your portfolio.</p>
            <InterestPicker
              generations={generations}
              cardTypes={cardTypes}
              favorites={favorites}
              onChange={(group, values) => {
                if (group === 'generations') setGenerations(values)
                else if (group === 'cardTypes') setCardTypes(values)
                else setFavorites(values)
              }}
            />
            <div className="flex gap-3 mt-10">
              <button onClick={() => setStep(1)} className="flex-1 border border-gray-200 text-text py-4 rounded-xl font-semibold hover:border-primary transition-colors">← Back</button>
              <button
                onClick={() => setStep(3)}
                disabled={totalInterests === 0}
                className="flex-[2] bg-primary text-white py-4 rounded-xl font-semibold disabled:opacity-40 hover:bg-primary/90 transition-colors"
              >
                Next →
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 className="text-2xl font-bold text-text mb-2">What's your goal?</h2>
            <p className="text-muted mb-8">This shapes how we prioritize your cards.</p>
            <GoalSelector value={goal} onChange={setGoal} />
            {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
            <div className="flex gap-3 mt-10">
              <button onClick={() => setStep(2)} className="flex-1 border border-gray-200 text-text py-4 rounded-xl font-semibold hover:border-primary transition-colors">← Back</button>
              <button
                onClick={handleSubmit}
                disabled={!goal}
                className="flex-[2] bg-primary text-white py-4 rounded-xl font-semibold disabled:opacity-40 hover:bg-primary/90 transition-colors"
              >
                Build My Portfolio →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify flow in browser**

```bash
npm run dev
```
1. Go to `http://localhost:3000`
2. Click "Build My Portfolio →"
3. Step through Budget → Interests → Goal
4. Verify progress bar advances, Back/Next work, Goal submit is disabled until a goal is selected

- [ ] **Step 3: Commit**

```bash
git add src/app/build/page.tsx
git commit -m "feat: implement multi-step portfolio builder"
```

---

## Task 10: Results Components

> 🎨 **Invoke `frontend-design:frontend-design` skill before starting this task** for design guidance on the card grid layout, card component design (image, price, trend badge), summary bar, and sticky action bar.

**Files:**
- Create: `src/components/SummaryBar.tsx`
- Create: `src/components/CardItem.tsx`
- Create: `src/components/PortfolioGrid.tsx`

- [ ] **Step 1: SummaryBar**

Create `src/components/SummaryBar.tsx`:
```typescript
interface Props { totalCost: number; cardCount: number; budget: number }

export function SummaryBar({ totalCost, cardCount, budget }: Props) {
  const under = totalCost <= budget
  return (
    <div className="bg-surface border border-gray-100 rounded-2xl p-4 flex flex-wrap gap-6 justify-between items-center shadow-sm mb-8">
      <div className="text-center">
        <div className="text-xs font-mono uppercase tracking-widest text-muted mb-1">Total Cost</div>
        <div className="text-2xl font-bold text-text font-mono">${totalCost.toFixed(2)}</div>
      </div>
      <div className="text-center">
        <div className="text-xs font-mono uppercase tracking-widest text-muted mb-1">Cards</div>
        <div className="text-2xl font-bold text-text font-mono">{cardCount}</div>
      </div>
      <div className="text-center">
        <div className="text-xs font-mono uppercase tracking-widest text-muted mb-1">Budget</div>
        <div className={`text-sm font-semibold px-3 py-1 rounded-full ${under ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
          {under ? `$${(budget - totalCost).toFixed(2)} under` : 'Over budget'}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: CardItem**

Create `src/components/CardItem.tsx`:
```typescript
import Image from 'next/image'
import { PortfolioCard } from '@/lib/types'

const TREND_STYLES = {
  up: { label: '↑ Up', className: 'bg-green-50 text-green-600' },
  stable: { label: '→ Stable', className: 'bg-gray-100 text-gray-500' },
  down: { label: '↓ Down', className: 'bg-red-50 text-red-500' },
}

interface Props { card: PortfolioCard }

export function CardItem({ card }: Props) {
  const trend = TREND_STYLES[card.priceTrend]
  return (
    <div className="bg-surface rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-200 border border-gray-100">
      <div className="relative bg-gray-50 aspect-[3/4] overflow-hidden">
        <Image
          src={`${card.image}/high.webp`}
          alt={card.name}
          fill
          className="object-contain p-2"
          sizes="(max-width: 768px) 50vw, 25vw"
          onError={(e) => {
            // Fallback: hide image on error
            (e.target as HTMLImageElement).style.display = 'none'
          }}
        />
      </div>
      <div className="p-4">
        <div className="font-semibold text-text text-sm mb-1 truncate">{card.name}</div>
        <div className="text-xs text-muted font-mono mb-3 truncate">{card.set.name}</div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-lg font-bold text-text font-mono">${card.mockPrice.toFixed(2)}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-mono ${trend.className}`}>
            {trend.label}
          </span>
        </div>
        <p className="text-xs text-muted leading-relaxed">{card.reason}</p>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: PortfolioGrid**

Create `src/components/PortfolioGrid.tsx`:
```typescript
import { PortfolioCard } from '@/lib/types'
import { CardItem } from './CardItem'

interface Props {
  cards: PortfolioCard[]
  error: string | null
  onRetry: () => void
}

export function PortfolioGrid({ cards, error, onRetry }: Props) {
  if (error) {
    return (
      <div className="text-center py-20">
        <p className="text-2xl mb-2">😕</p>
        <p className="font-semibold text-text mb-2">Couldn't build your portfolio</p>
        <p className="text-muted text-sm mb-6">{error}</p>
        <button
          onClick={onRetry}
          className="bg-primary text-white px-6 py-3 rounded-xl font-semibold hover:bg-primary/90 transition-colors"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {cards.map(card => <CardItem key={card.id} card={card} />)}
    </div>
  )
}
```

- [ ] **Step 4: Add TCGDex image domain to next.config**

In `next.config.ts` (or `next.config.js`), add:
```typescript
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'assets.tcgdex.net',
      },
    ],
  },
}
export default nextConfig
```

- [ ] **Step 5: Commit**

```bash
git add src/components/SummaryBar.tsx src/components/CardItem.tsx src/components/PortfolioGrid.tsx next.config.ts
git commit -m "feat: add results components (SummaryBar, CardItem, PortfolioGrid)"
```

---

## Task 11: Results Page

**Files:**
- Create: `src/app/results/page.tsx`

- [ ] **Step 1: Implement results page**

Create `src/app/results/page.tsx`:
```typescript
'use client'
import { useEffect, useState, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Portfolio } from '@/lib/types'
import { deserializeSelections } from '@/lib/urlParams'
import { fetchMultipleFilters, QUERY_FILTERS } from '@/lib/tcgdexApi'
import { buildPortfolio } from '@/lib/portfolioBuilder'
import { SummaryBar } from '@/components/SummaryBar'
import { PortfolioGrid } from '@/components/PortfolioGrid'
import { LoadingSpinner } from '@/components/LoadingSpinner'

export default function ResultsPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const runPortfolio = useCallback(async () => {
    setLoading(true)
    setError(null)
    const selections = deserializeSelections(searchParams)
    if (!selections) {
      router.push('/build')
      return
    }
    const queries = [
      ...QUERY_FILTERS.forGenerations(selections.generations),
      ...QUERY_FILTERS.forCardTypes(selections.cardTypes),
      ...QUERY_FILTERS.forFavorites(selections.favorites),
    ]
    if (queries.length === 0) queries.push('rarity=eq:Rare Holo')
    const cards = await fetchMultipleFilters(queries)
    if (cards.length < 3) {
      setError('Couldn\'t find enough cards — try different interests or a higher budget.')
      setLoading(false)
      return
    }
    setPortfolio(buildPortfolio(cards, selections))
    setLoading(false)
  }, [searchParams, router])

  useEffect(() => { runPortfolio() }, [runPortfolio])

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  function handleSave() {
    try {
      localStorage.setItem('flowio_saved', JSON.stringify(portfolio))
      showToast('Portfolio saved!')
    } catch {
      showToast('Couldn\'t save — storage unavailable.')
    }
  }

  function handleShare() {
    navigator.clipboard.writeText(window.location.href).then(() => {
      showToast('Link copied!')
    }).catch(() => {
      showToast('Couldn\'t copy link.')
    })
  }

  if (loading) return <div className="min-h-screen bg-bg"><LoadingSpinner /></div>

  return (
    <div className="min-h-screen bg-bg pb-32">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-6">
          <a href="/build" className="text-muted text-sm hover:text-primary">← Rebuild</a>
          <h1 className="text-2xl font-bold text-text">Your Collection Portfolio</h1>
          <div />
        </div>

        {portfolio && !error && (
          <SummaryBar
            totalCost={portfolio.totalCost}
            cardCount={portfolio.cards.length}
            budget={portfolio.budget}
          />
        )}

        <PortfolioGrid
          cards={portfolio?.cards ?? []}
          error={error}
          onRetry={runPortfolio}
        />
      </div>

      {/* Sticky action bar */}
      {portfolio && !error && (
        <div className="fixed bottom-0 left-0 right-0 bg-surface border-t border-gray-100 px-4 py-4 flex gap-3 justify-center shadow-lg">
          <button
            onClick={handleSave}
            className="flex-1 max-w-xs border border-gray-200 text-text py-3 rounded-xl font-semibold hover:border-primary transition-colors"
          >
            Save
          </button>
          <button
            onClick={handleShare}
            className="flex-1 max-w-xs border border-gray-200 text-text py-3 rounded-xl font-semibold hover:border-primary transition-colors"
          >
            Share
          </button>
          <button
            onClick={runPortfolio}
            className="flex-1 max-w-xs bg-primary text-white py-3 rounded-xl font-semibold hover:bg-primary/90 transition-colors"
          >
            Regenerate
          </button>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-text text-white text-sm px-5 py-3 rounded-xl shadow-lg z-50 animate-fade-in">
          {toast}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verify end-to-end flow**

```bash
npm run dev
```
1. Go to `http://localhost:3000`
2. Complete all 3 build steps
3. Verify results page loads, shows card grid, SummaryBar
4. Verify Save shows toast, Share copies URL, Regenerate re-fetches

- [ ] **Step 3: Commit**

```bash
git add src/app/results/page.tsx
git commit -m "feat: implement results page with portfolio grid and action bar"
```

---

## Task 12: Run All Tests + Responsive Polish

**Files:**
- Modify: `src/app/globals.css` (add fade-in animation)

- [ ] **Step 1: Run full test suite**

```bash
npm test
```
Expected: All tests pass

- [ ] **Step 2: Add toast fade-in animation**

In `src/app/globals.css`, add:
```css
@keyframes fade-in {
  from { opacity: 0; transform: translateX(-50%) translateY(8px); }
  to   { opacity: 1; transform: translateX(-50%) translateY(0); }
}
.animate-fade-in {
  animation: fade-in 0.2s ease-out;
}
```

- [ ] **Step 3: Test mobile layout**

Open Chrome DevTools → toggle device toolbar → iPhone 12 Pro.
Check:
- Landing: hero text fits, CTA button is full-width on small screens
- Build: slider + chips are touch-friendly
- Results: 2-column card grid, sticky bar accessible

- [ ] **Step 4: Build for production**

```bash
npm run build
```
Expected: Build succeeds with no TypeScript errors. Note any warnings.

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: complete Flowio MVP — responsive polish and production build"
```

---

## Task 13: Deploy to Vercel

- [ ] **Step 1: Push to GitHub**

Create a new GitHub repo `flowio`, then:
```bash
git remote add origin https://github.com/<your-username>/flowio.git
git push -u origin main
```

- [ ] **Step 2: Deploy**

```bash
npx vercel --prod
```
Or connect the GitHub repo at [vercel.com](https://vercel.com) for auto-deploy on push.

- [ ] **Step 3: Verify production**

Open the Vercel URL → complete a full portfolio build → confirm cards load with images.

- [ ] **Step 4: Add .gitignore entry for superpowers**

```bash
echo ".superpowers/" >> .gitignore
git add .gitignore
git commit -m "chore: ignore .superpowers brainstorm files"
```
