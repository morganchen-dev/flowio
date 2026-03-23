import type { Portfolio } from '@/lib/types'
import CardItem from './CardItem'
import Link from 'next/link'

interface Props {
  portfolio: Portfolio
}

export default function PortfolioGrid({ portfolio }: Props) {
  const { cards } = portfolio

  if (cards.length < 3) {
    return (
      <div
        className="rounded-2xl border p-12 text-center"
        style={{ background: '#fff', borderColor: '#e0ddd6' }}
      >
        <div className="font-mono text-4xl mb-4" style={{ color: '#e0ddd6' }}>
          ◎
        </div>
        <h3 className="font-bold text-lg mb-2" style={{ color: '#1a1714' }}>
          Not enough cards found
        </h3>
        <p className="text-sm mb-6 max-w-sm mx-auto" style={{ color: '#8a8478' }}>
          We couldn&apos;t find enough cards matching your preferences within your budget.
          Try increasing your budget or broadening your interests.
        </p>
        <Link
          href="/build"
          className="inline-flex items-center gap-2 text-white px-6 py-3 rounded-full font-semibold text-sm"
          style={{ background: '#e63946' }}
        >
          Retry
        </Link>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {cards.map((card, i) => (
        <CardItem key={card.id} card={card} index={i} />
      ))}
    </div>
  )
}
