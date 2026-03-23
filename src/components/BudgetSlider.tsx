'use client'

interface Props {
  value: number
  onChange: (v: number) => void
}

const MIN = 20
const MAX = 500

export default function BudgetSlider({ value, onChange }: Props) {
  const pct = ((value - MIN) / (MAX - MIN)) * 100

  return (
    <div className="py-2">
      {/* Value display */}
      <div className="flex items-baseline gap-1 mb-6">
        <span
          className="font-mono font-bold"
          style={{ fontSize: 'clamp(2.5rem, 6vw, 4rem)', color: '#1a1714', lineHeight: 1 }}
        >
          ${value}
        </span>
        <span className="font-mono text-sm" style={{ color: '#8a8478' }}>
          budget
        </span>
      </div>

      {/* Slider track */}
      <div className="relative h-1.5 rounded-full mb-4" style={{ background: '#e0ddd6' }}>
        {/* Filled portion */}
        <div
          className="absolute left-0 top-0 h-full rounded-full transition-all duration-100"
          style={{ width: `${pct}%`, background: '#e63946' }}
        />
        {/* Native input layered on top */}
        <input
          type="range"
          min={MIN}
          max={MAX}
          step={5}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full opacity-0 cursor-pointer h-full"
          aria-label="Budget amount"
        />
        {/* Thumb */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 shadow-md pointer-events-none transition-all duration-100"
          style={{
            left: `${pct}%`,
            transform: `translate(-50%, -50%)`,
            background: '#fff',
            borderColor: '#e63946',
          }}
        />
      </div>

      {/* Min / Max labels */}
      <div className="flex justify-between">
        <span className="font-mono text-xs" style={{ color: '#8a8478' }}>
          ${MIN}
        </span>
        <span className="font-mono text-xs" style={{ color: '#8a8478' }}>
          ${MAX}
        </span>
      </div>
    </div>
  )
}
