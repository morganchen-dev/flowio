'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { deserializeSelections } from '@/lib/urlParams'
import { fetchMultipleFilters, QUERY_FILTERS } from '@/lib/tcgdexApi'
import { buildPortfolio } from '@/lib/portfolioBuilder'
import type { Portfolio } from '@/lib/types'
import SummaryBar from '@/components/SummaryBar'
import PortfolioGrid from '@/components/PortfolioGrid'
import LoadingSpinner from '@/components/LoadingSpinner'

type Status = 'loading' | 'done' | 'error'

function ResultsContent() {
  const searchParams = useSearchParams()
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    async function load() {
      const selections = deserializeSelections(searchParams)
      if (!selections) {
        setStatus('error')
        return
      }

      const queries = [
        ...QUERY_FILTERS.forGenerations(selections.generations),
        ...QUERY_FILTERS.forCardTypes(selections.cardTypes),
        ...QUERY_FILTERS.forFavorites(selections.favorites),
      ]

      const effectiveQueries = queries.length > 0
        ? queries
        : ['rarity=eq:Rare Holo', 'rarity=eq:Illustration Rare']

      const candidates = await fetchMultipleFilters(effectiveQueries)
      const result = buildPortfolio(candidates, selections)
      setPortfolio(result)
      setStatus('done')
    }

    load()
  }, [searchParams])

  if (status === 'loading') {
    return <LoadingSpinner message="Fetching cards from TCGDex…" />
  }

  if (status === 'error' || !portfolio) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="font-mono text-4xl mb-4" style={{ color: '#e0ddd6' }}>
            ✦
          </div>
          <h2 className="font-bold text-xl mb-2" style={{ color: '#1a1714' }}>
            Invalid portfolio link
          </h2>
          <p className="text-sm mb-6" style={{ color: '#8a8478' }}>
            This link is missing required parameters.
          </p>
          <Link
            href="/build"
            className="inline-flex items-center gap-2 text-white px-6 py-3 rounded-full font-semibold text-sm"
            style={{ background: '#e63946' }}
          >
            Start over
          </Link>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <Link
            href="/build"
            className="inline-flex items-center gap-2 font-mono text-xs mb-4"
            style={{ color: '#8a8478' }}
          >
            ← Rebuild
          </Link>
          <h1
            className="font-bold"
            style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', lineHeight: 1.1 }}
          >
            Your portfolio
          </h1>
          <p className="font-mono text-sm mt-1" style={{ color: '#8a8478' }}>
            {portfolio.selections.goal} · ${portfolio.selections.budget} budget
          </p>
        </div>
        <Link href="/" className="font-mono text-xs hidden sm:block" style={{ color: '#8a8478' }}>
          Flowio
        </Link>
      </div>

      <SummaryBar portfolio={portfolio} />
      <PortfolioGrid portfolio={portfolio} />
    </>
  )
}

export default function ResultsPage() {
  return (
    <main
      className="min-h-screen py-12 px-6"
      style={{ background: '#faf8f5', color: '#1a1714' }}
    >
      <div className="max-w-5xl mx-auto">
        <Suspense fallback={<LoadingSpinner message="Loading…" />}>
          <ResultsContent />
        </Suspense>
      </div>
    </main>
  )
}
