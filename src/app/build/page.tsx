'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { UserSelections } from '@/lib/types'
import { serializeSelections } from '@/lib/urlParams'
import ProgressBar from '@/components/ProgressBar'
import BudgetSlider from '@/components/BudgetSlider'
import InterestPicker from '@/components/InterestPicker'
import GoalSelector from '@/components/GoalSelector'

const GENERATIONS = [
  'Gen 1 (Kanto)',
  'Gen 2 (Johto)',
  'Gen 3 (Hoenn)',
  'Gen 4 (Sinnoh)',
  'Gen 5+',
]

const CARD_TYPES = [
  'Illustration Rare',
  'Special Art Rare',
  'Full Art',
  'Vintage Holos',
]

const FAVORITES = [
  'Charizard',
  'Pikachu',
  'Eeveelutions',
  'Legendary Birds',
  'Dragon types',
]

const STEP_LABELS = ['Budget', 'Interests', 'Goal']

const DEFAULT_SELECTIONS: UserSelections = {
  budget: 100,
  generations: [],
  cardTypes: [],
  favorites: [],
  goal: 'display',
}

export default function BuildPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [selections, setSelections] = useState<UserSelections>(DEFAULT_SELECTIONS)

  function update<K extends keyof UserSelections>(key: K, val: UserSelections[K]) {
    setSelections((s) => ({ ...s, [key]: val }))
  }

  function submit() {
    const params = serializeSelections(selections)
    router.push(`/results?${params.toString()}`)
  }

  return (
    <main
      className="min-h-screen py-12 px-6"
      style={{ background: '#faf8f5', color: '#1a1714' }}
    >
      <div className="max-w-xl mx-auto">
        {/* Back to home */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs mb-10 transition-colors"
          style={{ color: '#8a8478' }}
        >
          ← Back
        </Link>

        {/* Header */}
        <div className="mb-8">
          <h1 className="font-bold text-3xl mb-2" style={{ lineHeight: 1.1 }}>
            {step === 1 && 'What\'s your budget?'}
            {step === 2 && 'What do you love?'}
            {step === 3 && 'What\'s your goal?'}
          </h1>
          <p className="text-sm" style={{ color: '#8a8478' }}>
            {step === 1 && 'We\'ll never suggest cards that put you over.'}
            {step === 2 && 'Pick generations, card types, and favourite Pokémon. All optional.'}
            {step === 3 && 'This shapes how we pick and rank cards for you.'}
          </p>
        </div>

        <ProgressBar step={step} total={3} labels={STEP_LABELS} />

        {/* Step content */}
        <div className="bg-white rounded-2xl border p-6 mb-6" style={{ borderColor: '#e0ddd6' }}>
          {step === 1 && (
            <BudgetSlider
              value={selections.budget}
              onChange={(v) => update('budget', v)}
            />
          )}

          {step === 2 && (
            <div className="space-y-0">
              <InterestPicker
                label="Generations"
                hint="optional"
                options={GENERATIONS}
                selected={selections.generations}
                onChange={(v) => update('generations', v)}
              />
              <InterestPicker
                label="Card types"
                hint="optional"
                options={CARD_TYPES}
                selected={selections.cardTypes}
                onChange={(v) => update('cardTypes', v)}
              />
              <InterestPicker
                label="Favourite Pokémon"
                hint="optional · pick up to 3"
                options={FAVORITES}
                selected={selections.favorites}
                onChange={(v) => update('favorites', v)}
                maxSelect={3}
              />
            </div>
          )}

          {step === 3 && (
            <GoalSelector
              value={selections.goal}
              onChange={(v) => update('goal', v)}
            />
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          {step > 1 ? (
            <button
              onClick={() => setStep((s) => s - 1)}
              className="font-mono text-sm transition-colors"
              style={{ color: '#8a8478' }}
            >
              ← Back
            </button>
          ) : (
            <span />
          )}

          {step < 3 ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-2 text-white px-6 py-3 rounded-full font-semibold text-sm transition-colors"
              style={{ background: '#e63946' }}
            >
              Next →
            </button>
          ) : (
            <button
              onClick={submit}
              className="inline-flex items-center gap-2 text-white px-6 py-3 rounded-full font-semibold text-sm transition-colors"
              style={{ background: '#e63946' }}
            >
              Build my portfolio ✦
            </button>
          )}
        </div>
      </div>
    </main>
  )
}
