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
