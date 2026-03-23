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
