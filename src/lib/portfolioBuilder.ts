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
    let hash = 0
    for (const c of card.id) hash = (hash * 31 + c.charCodeAt(0)) >>> 0
    return ((hash % 100) / 100) * base + base
  }
  return base
}

function getMatchedInterest(card: TCGDexCard, selections: UserSelections): string {
  const favMatch = selections.favorites.find(f =>
    card.name.toLowerCase().includes(f.toLowerCase())
  )
  if (favMatch) return favMatch
  if (selections.cardTypes.length > 0) return selections.cardTypes[0]
  if (selections.generations.length > 0) return selections.generations[0]
  return ''
}

function getReason(card: TCGDexCard, goal: UserSelections['goal'], interest: string): string {
  if (interest === 'Charizard' && goal === 'value')
    return `Top Charizard pick. Strong demand and steady appeal.`
  if (goal === 'display' && ['Illustration Rare', 'Special Art Rare'].includes(normalizeRarity(card.rarity)))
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
  }

  const scored = pool
    .map(card => ({ card, score: scoreCard(card, selections.goal) }))
    .sort((a, b) => b.score - a.score)

  const [minTarget, maxTarget] = getCardCountTarget(selections.budget)
  let remaining = selections.budget
  const picked: PortfolioCard[] = []

  for (const { card } of scored) {
    if (remaining <= 0) break
    if (picked.length >= maxTarget) break
    const price = getMockPrice(card.id, card.rarity)
    if (price > remaining) continue  // never exceed budget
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
