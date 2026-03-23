'use client'

import Link from 'next/link'

const FEATURES = [
  {
    glyph: '◈',
    label: 'Budget-Smart',
    desc: 'Set your limit. We pick cards that fit — never a dollar over.',
  },
  {
    glyph: '◉',
    label: 'Taste-Driven',
    desc: 'Your favourite Pokémon, generation, and card type. We curate the rest.',
  },
  {
    glyph: '◎',
    label: 'Share-Ready',
    desc: 'One link captures your whole portfolio. Save it, share it, flex it.',
  },
]

const RARITY_CHIPS = ['Illustration Rare', 'Special Art Rare', 'Rare Holo', 'Full Art']

export default function LandingHero() {
  return (
    <main className="min-h-screen overflow-hidden" style={{ background: '#faf8f5', color: '#1a1714' }}>

      {/* ── Nav ── */}
      <nav className="flex items-center justify-between px-8 py-6 max-w-6xl mx-auto">
        <span className="font-mono text-sm tracking-[0.2em] uppercase" style={{ color: '#1a1714' }}>
          Flowio
        </span>
        <span className="font-mono text-xs hidden sm:block" style={{ color: '#8a8478' }}>
          Pokemon TCG Portfolio Builder
        </span>
      </nav>

      {/* ── Hero ── */}
      <section className="max-w-6xl mx-auto px-8 pt-12 pb-28 relative">

        {/* Decorative card stack — right side, desktop only */}
        <div
          className="absolute right-8 top-4 hidden lg:block select-none pointer-events-none"
          aria-hidden="true"
        >
          <div className="relative w-44 h-60">
            {/* back cards */}
            <div
              className="absolute inset-0 rounded-2xl border"
              style={{
                background: 'rgba(230,57,70,0.06)',
                borderColor: 'rgba(230,57,70,0.18)',
                transform: 'rotate(14deg) translate(8px,6px)',
              }}
            />
            <div
              className="absolute inset-0 rounded-2xl border"
              style={{
                background: 'rgba(230,57,70,0.1)',
                borderColor: 'rgba(230,57,70,0.25)',
                transform: 'rotate(7deg) translate(4px,3px)',
              }}
            />
            {/* front card */}
            <div
              className="absolute inset-0 rounded-2xl border flex flex-col items-center justify-center gap-3 shadow-xl"
              style={{ background: '#fff', borderColor: '#e0ddd6' }}
            >
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-3xl"
                style={{ background: 'rgba(230,57,70,0.08)' }}
              >
                ✦
              </div>
              <div className="font-mono text-xs text-center px-4" style={{ color: '#8a8478' }}>
                Special Art Rare
              </div>
            </div>
          </div>
        </div>

        {/* Red rule + label */}
        <div className="flex items-center gap-4 mb-10">
          <div className="h-px w-10" style={{ background: '#e63946' }} />
          <span
            className="font-mono text-xs tracking-[0.2em] uppercase"
            style={{ color: '#e63946' }}
          >
            Build your portfolio
          </span>
        </div>

        {/* Headline */}
        <h1
          className="font-bold leading-[0.92] tracking-tight mb-10"
          style={{ fontSize: 'clamp(3.5rem, 8vw, 6.5rem)' }}
        >
          Build your
          <br />
          <em
            className="not-italic"
            style={{ color: '#e63946' }}
          >
            perfect
          </em>
          <br />
          collection.
        </h1>

        {/* Tagline */}
        <p className="font-mono text-base mb-4 max-w-sm leading-relaxed" style={{ color: '#8a8478' }}>
          Your budget.&ensp;Your taste.&ensp;Your collection.
        </p>
        <p className="text-base mb-12 max-w-md leading-relaxed" style={{ color: '#8a8478' }}>
          Tell us your budget and what you love — Flowio builds a curated
          TCG portfolio you can save and share in seconds.
        </p>

        {/* Rarity chips */}
        <div className="flex flex-wrap gap-2 mb-12">
          {RARITY_CHIPS.map((r) => (
            <span
              key={r}
              className="font-mono text-xs px-3 py-1.5 rounded-full border"
              style={{ borderColor: '#e0ddd6', color: '#8a8478' }}
            >
              {r}
            </span>
          ))}
        </div>

        {/* CTA */}
        <Link
          href="/build"
          className="inline-flex items-center gap-3 text-white px-8 py-4 rounded-full font-semibold text-lg transition-colors duration-200 group"
          style={{ background: '#e63946' }}
          onMouseEnter={(e) => (e.currentTarget.style.background = '#c1121f')}
          onMouseLeave={(e) => (e.currentTarget.style.background = '#e63946')}
        >
          Start Building
          <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">
            →
          </span>
        </Link>

        {/* Divider */}
        <div className="mt-24 mb-16 h-px" style={{ background: '#e0ddd6' }} />

        {/* Feature grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {FEATURES.map((f) => (
            <div key={f.label}>
              <div
                className="font-mono text-2xl mb-4"
                style={{ color: '#e63946' }}
              >
                {f.glyph}
              </div>
              <h3 className="font-bold text-xl mb-2">{f.label}</h3>
              <p className="text-sm leading-relaxed" style={{ color: '#8a8478' }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer
        className="border-t px-8 py-6 max-w-6xl mx-auto flex items-center justify-between"
        style={{ borderColor: '#e0ddd6' }}
      >
        <span className="font-mono text-xs" style={{ color: '#8a8478' }}>
          Flowio — Pokemon TCG Portfolio Builder
        </span>
        <span className="font-mono text-xs" style={{ color: '#8a8478' }}>
          Prices are estimates for illustrative purposes
        </span>
      </footer>
    </main>
  )
}
