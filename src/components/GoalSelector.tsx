'use client'

import type { UserSelections } from '@/lib/types'

interface GoalOption {
  value: UserSelections['goal']
  label: string
  glyph: string
  desc: string
}

const GOALS: GoalOption[] = [
  {
    value: 'display',
    label: 'Display',
    glyph: '◈',
    desc: 'Beautiful cards worth showing off — Illustration Rares and Special Art.',
  },
  {
    value: 'value',
    label: 'Value',
    glyph: '◉',
    desc: 'Cards with strong collector demand and steady long-term appeal.',
  },
  {
    value: 'complete-set',
    label: 'Complete a Set',
    glyph: '◎',
    desc: 'Focus on a single set to work toward a full collection.',
  },
  {
    value: 'best',
    label: 'Best of Everything',
    glyph: '✦',
    desc: 'Mix it up — a curated selection of the best available picks.',
  },
]

interface Props {
  value: UserSelections['goal']
  onChange: (goal: UserSelections['goal']) => void
}

export default function GoalSelector({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {GOALS.map((goal) => {
        const active = value === goal.value
        return (
          <button
            key={goal.value}
            onClick={() => onChange(goal.value)}
            className="text-left p-5 rounded-2xl border transition-all duration-150"
            style={{
              background: active ? 'rgba(230,57,70,0.04)' : '#fff',
              borderColor: active ? '#e63946' : '#e0ddd6',
              borderWidth: active ? '1.5px' : '1px',
            }}
          >
            <div
              className="font-mono text-xl mb-2"
              style={{ color: active ? '#e63946' : '#8a8478' }}
            >
              {goal.glyph}
            </div>
            <div
              className="font-semibold text-sm mb-1"
              style={{ color: active ? '#1a1714' : '#1a1714' }}
            >
              {goal.label}
            </div>
            <div className="text-xs leading-relaxed" style={{ color: '#8a8478' }}>
              {goal.desc}
            </div>
          </button>
        )
      })}
    </div>
  )
}
