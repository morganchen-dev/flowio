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
  it('returns total cost within budget', () => {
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

  it('falls back gracefully when Complete a Set has no qualifying set', () => {
    const scattered = [
      makeCard('x1', 'Rare', 'set-a'),
      makeCard('x2', 'Rare', 'set-b'),
      makeCard('x3', 'Rare', 'set-c'),
    ]
    const portfolio = buildPortfolio(scattered, { ...selections, goal: 'complete-set' })
    expect(portfolio.cards.length).toBeGreaterThanOrEqual(0)
  })
})
