interface Props {
  message?: string
}

export default function LoadingSpinner({ message = 'Building your portfolio…' }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-6">
      {/* Spinner ring */}
      <div className="relative w-12 h-12">
        <div
          className="absolute inset-0 rounded-full border-2"
          style={{ borderColor: '#e0ddd6' }}
        />
        <div
          className="absolute inset-0 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: '#e63946', borderTopColor: 'transparent' }}
        />
      </div>
      <p className="font-mono text-sm" style={{ color: '#8a8478' }}>
        {message}
      </p>
    </div>
  )
}
