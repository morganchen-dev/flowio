interface Props {
  step: number
  total: number
  labels?: string[]
}

export default function ProgressBar({ step, total, labels }: Props) {
  return (
    <div className="mb-8">
      <div className="flex gap-1.5 mb-3">
        {Array.from({ length: total }, (_, i) => (
          <div
            key={i}
            className="h-0.5 flex-1 rounded-full transition-all duration-500"
            style={{ background: i < step ? '#e63946' : '#e0ddd6' }}
          />
        ))}
      </div>
      {labels && (
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs" style={{ color: '#e63946' }}>
            {step} / {total}
          </span>
          <span className="font-mono text-xs" style={{ color: '#8a8478' }}>
            — {labels[step - 1]}
          </span>
        </div>
      )}
    </div>
  )
}
