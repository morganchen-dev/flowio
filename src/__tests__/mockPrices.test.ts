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
