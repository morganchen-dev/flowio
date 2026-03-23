'use client'

interface Props {
  label: string
  hint?: string
  options: string[]
  selected: string[]
  onChange: (selected: string[]) => void
  maxSelect?: number
}

export default function InterestPicker({
  label,
  hint,
  options,
  selected,
  onChange,
  maxSelect,
}: Props) {
  function toggle(option: string) {
    if (selected.includes(option)) {
      onChange(selected.filter((s) => s !== option))
    } else {
      if (maxSelect && selected.length >= maxSelect) return
      onChange([...selected, option])
    }
  }

  return (
    <div className="mb-6">
      <div className="flex items-baseline gap-2 mb-2">
        <h3 className="font-semibold text-base" style={{ color: '#1a1714' }}>
          {label}
        </h3>
        {hint && (
          <span className="font-mono text-xs" style={{ color: '#8a8478' }}>
            {hint}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.includes(opt)
          return (
            <button
              key={opt}
              onClick={() => toggle(opt)}
              className="px-4 py-2 rounded-full text-sm font-medium border transition-all duration-150"
              style={{
                background: active ? '#e63946' : '#fff',
                borderColor: active ? '#e63946' : '#e0ddd6',
                color: active ? '#fff' : '#1a1714',
              }}
            >
              {opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}
