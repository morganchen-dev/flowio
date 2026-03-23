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
