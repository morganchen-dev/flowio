'use client'

import { useState } from 'react'
import type { Portfolio } from '@/lib/types'
import { serializeSelections } from '@/lib/urlParams'

interface Props {
  portfolio: Portfolio
}

export default function SummaryBar({ portfolio }: Props) {
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)

  const remaining = portfolio.budget - portfolio.totalCost
  const pct = Math.round((portfolio.totalCost / portfolio.budget) * 100)

  function handleShare() {
    const params = serializeSelections(portfolio.selections)
    const url = `${window.location.origin}/results?${params.toString()}`
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  function handleSave() {
    const existing = JSON.parse(localStorage.getItem('flowio_saved') ?? '[]')
    const entry = {
      id: Date.now(),
      savedAt: new Date().toISOString(),
      portfolio,
    }
    localStorage.setItem('flowio_saved', JSON.stringify([entry, ...existing].slice(0, 20)))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div
      className="rounded-2xl border p-5 mb-8"
      style={{ background: '#fff', borderColor: '#e0ddd6' }}
    >
      {/* Top row: stats */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
        <div>
          <div className="flex items-baseline gap-2">
            <span
              className="font-mono font-bold"
              style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', color: '#1a1714', lineHeight: 1 }}
            >
              ${portfolio.totalCost.toFixed(2)}
            </span>
            <span className="font-mono text-sm" style={{ color: '#8a8478' }}>
              / ${portfolio.budget} budget
            </span>
          </div>
          <div className="font-mono text-xs mt-1" style={{ color: '#8a8478' }}>
            {portfolio.cards.length} card{portfolio.cards.length !== 1 ? 's' : ''} ·{' '}
            <span style={{ color: '#1a1714' }}>
              ${remaining.toFixed(2)} remaining
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-full font-mono text-xs border transition-all"
            style={{
              borderColor: saved ? '#e63946' : '#e0ddd6',
              color: saved ? '#e63946' : '#8a8478',
            }}
          >
            {saved ? '✓ Saved' : '◎ Save'}
          </button>
          <button
            onClick={handleShare}
            className="px-4 py-2 rounded-full font-mono text-xs text-white transition-all"
            style={{ background: copied ? '#1a1714' : '#e63946' }}
          >
            {copied ? '✓ Copied' : '↑ Share link'}
          </button>
        </div>
      </div>

      {/* Budget bar */}
      <div className="h-1 rounded-full overflow-hidden" style={{ background: '#f0ede8' }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${Math.min(pct, 100)}%`, background: '#e63946' }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="font-mono text-xs" style={{ color: '#e63946' }}>
          {pct}% used
        </span>
        <span className="font-mono text-xs" style={{ color: '#8a8478' }}>
          {100 - pct}% remaining
        </span>
      </div>
    </div>
  )
}
