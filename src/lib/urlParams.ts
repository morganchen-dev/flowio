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
