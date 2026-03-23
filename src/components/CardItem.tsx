import Image from 'next/image'
import type { PortfolioCard } from '@/lib/types'

interface Props {
  card: PortfolioCard
  index: number
}

const TREND_CONFIG = {
  up: { symbol: '↑', label: 'Trending up', color: '#16a34a' },
  stable: { symbol: '→', label: 'Stable', color: '#8a8478' },
  down: { symbol: '↓', label: 'Trending down', color: '#e63946' },
}

export default function CardItem({ card, index }: Props) {
  const trend = TREND_CONFIG[card.priceTrend]

  return (
    <article
      className="rounded-2xl overflow-hidden border flex flex-col animate-fade-in-up"
      style={{
        background: '#fff',
        borderColor: '#e0ddd6',
        animationDelay: `${index * 80}ms`,
        animationFillMode: 'both',
      }}
    >
      {/* Card image */}
      <div className="relative bg-[#f5f3f0] overflow-hidden" style={{ aspectRatio: '3/4' }}>
        <Image
          src={`${card.image}/high.webp`}
          alt={`${card.name} — ${card.rarity}`}
          fill
          className="object-contain p-2"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        />
        {/* Rarity chip overlay */}
        <div className="absolute top-2 left-2">
          <span
            className="font-mono text-xs px-2 py-1 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.92)',
              color: '#8a8478',
              backdropFilter: 'blur(4px)',
              fontSize: '0.65rem',
            }}
          >
            {card.rarity}
          </span>
        </div>
      </div>

      {/* Card info */}
      <div className="p-4 flex flex-col gap-2 flex-1">
        <div>
          <h3 className="font-bold text-sm leading-tight" style={{ color: '#1a1714' }}>
            {card.name}
          </h3>
          <p className="font-mono text-xs mt-0.5" style={{ color: '#8a8478' }}>
            {card.set.name}
          </p>
        </div>

        {/* Price + trend */}
        <div className="flex items-center justify-between mt-auto pt-2 border-t" style={{ borderColor: '#f0ede8' }}>
          <span
            className="font-mono font-bold text-base"
            style={{ color: '#1a1714' }}
          >
            ${card.mockPrice.toFixed(2)}
          </span>
          <span
            className="font-mono text-sm font-bold"
            style={{ color: trend.color }}
            title={trend.label}
            aria-label={trend.label}
          >
            {trend.symbol}
          </span>
        </div>

        {/* Reason */}
        <p
          className="text-xs leading-relaxed"
          style={{ color: '#8a8478', fontStyle: 'italic' }}
        >
          {card.reason}
        </p>
      </div>
    </article>
  )
}
