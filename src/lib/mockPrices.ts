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
