import { fetchCardsByFilter, QUERY_FILTERS } from '@/lib/tcgdexApi'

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
