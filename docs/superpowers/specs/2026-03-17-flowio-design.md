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
- **Database:** None (MVP) — all client-side state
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
- 3 feature pills: "Real card data" / "Personalized picks" / "Track your collection"

### 2. Portfolio Builder (`/build`)
Multi-step form with progress bar (3 steps):

**Step 1 — Budget**
- Slider: $25–$1000, step $25
- Large amount display
- Next button

**Step 2 — Interests (multi-select chips)**
Groups:
- Generations: Gen 1 (Kanto), Gen 2 (Johto), Gen 3 (Hoenn), Gen 4 (Sinnoh), Gen 5+
- Card types: Full Art, Illustration Rare, Alt Art, Vintage Holos, Special Art Rare
- Fan favorites: Charizard, Eeveelutions, Pikachu, Legendary Birds, Dragon types

**Step 3 — Goal (single select)**
- Beautiful Display
- Long-Term Value
- Complete a Set
- Best of Everything

On submit: Pokeball loading spinner → portfolio generation → push to `/results` with state in URL params.

### 3. Results Page (`/results`)
- Header: "Your Collection Portfolio"
- Summary bar: Total Cost | Card Count | Budget status
- Responsive card grid (2–4 columns)
- Each card: image, name, set, mock price, price trend badge, 1-line reason
- Sticky bottom bar: Save (toast) / Share (copy URL) / Regenerate

---

## Data Layer

### TCGDex API

Base URL: `https://api.tcgdex.net/v2/en`

Key endpoints:
```
GET /cards?name=charizard          — search by name
GET /cards?rarity=Illustration+Rare — search by rarity
GET /cards?set.id=swsh3             — search by set
GET /cards/{id}                     — single card detail
```

Image URL pattern:
```
https://assets.tcgdex.net/en/{series}/{setId}/{localId}/high.webp
```

Card response shape (abbreviated):
```typescript
interface TCGDexCard {
  id: string
  localId: string
  name: string
  image: string        // base URL — append /high.webp
  rarity: string
  set: { id: string; name: string }
  types?: string[]
  category: string
}
```

### Mock Prices (`lib/mockPrices.ts`)

Deterministic price from card ID hash + rarity tier — same card always returns same price across renders.

```typescript
const RARITY_RANGES: Record<string, [number, number]> = {
  'Common':              [0.10,  2.00],
  'Uncommon':            [0.50,  5.00],
  'Rare':                [2.00, 20.00],
  'Rare Holo':           [3.00, 30.00],
  'Illustration Rare':  [15.00, 80.00],
  'Special Art Rare':   [30.00,150.00],
  'Rare Ultra':         [20.00, 80.00],
}
```

Price trend badge: seeded random — "up" / "stable" / "down".

---

## Portfolio Algorithm (`lib/portfolioBuilder.ts`)

1. **Build query filters** from user selections:
   - Generations → rarity + name queries scoped to known gen sets
   - Card types → rarity filter strings
   - Fan favorites → name filter strings

2. **Fetch cards** — parallel TCGDex requests per active filter, deduplicate by card ID, target ~100 candidates

3. **Assign mock prices** to each candidate

4. **Score by goal:**
   - Display → weight high-rarity cards
   - Value → weight mid-range holos and Rare+
   - Complete a Set → group by set, pick the most represented set, fill from it
   - Best of Everything → balanced weight across rarity tiers

5. **Greedy budget fill:**
   - Sort scored candidates best → worst
   - Add cards until budget is exhausted
   - Target 5–15 cards; adjust thresholds if budget is very low/high

6. **Attach reason strings** — template-based from card attributes and user goal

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
    PortfolioGrid.tsx
    CardItem.tsx
    LoadingSpinner.tsx
    ProgressBar.tsx
  lib/
    tcgdexApi.ts              (TCGDex fetch functions)
    mockPrices.ts             (deterministic price generation)
    portfolioBuilder.ts       (scoring + selection algorithm)
    types.ts                  (TypeScript interfaces)
```

---

## State & Routing

User selections passed as URL query params to `/results`:
```
/results?budget=200&interests=charizard,gen1&goal=value
```
Enables the Share button to copy a working URL.

---

## Out of Scope (MVP)

- Auth / user accounts
- Database / portfolio persistence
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
4. TCGDex API integration
5. Mock price generation
6. Portfolio algorithm
7. Results grid with card images
8. Goal selector step
9. Loading animation
10. Share / Regenerate / responsive polish
