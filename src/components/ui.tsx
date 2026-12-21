import { speak } from '../audio/speech'
import { sfx } from '../audio/sfx'
import { useSave } from '../store/useSave'

export function SpeakerButton({ text, size = 'md', className = '' }: { text: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const rate = useSave((s) => s.settings.rate)
  const dim = size === 'sm' ? 'w-9 h-9 text-base' : size === 'lg' ? 'w-16 h-16 text-3xl' : 'w-12 h-12 text-xl'
  return (
    <button
      type="button"
      aria-label={`${text} 발음 듣기`}
      onClick={(e) => {
        e.stopPropagation()
        speak(text, rate)
      }}
      className={`${dim} shrink-0 rounded-full bg-sky-100 text-sky-700 active:scale-90 transition grid place-items-center shadow-sm ${className}`}
    >
      🔊
    </button>
  )
}

export function Hearts({ hp, max }: { hp: number; max: number }) {
  return (
    <div className="flex gap-0.5 text-xl" aria-label={`하트 ${hp}/${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < hp ? '' : 'opacity-25 grayscale'}>
          ❤️
        </span>
      ))}
    </div>
  )
}

export function Bar({ value, max, color = 'bg-emerald-500', className = '' }: { value: number; max: number; color?: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={`h-3 w-full rounded-full bg-black/10 overflow-hidden ${className}`}>
      <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Stars({ n, size = 'text-xl' }: { n: number; size?: string }) {
  return (
    <span className={`${size} tracking-tight`} aria-label={`별 ${n}개`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? '' : 'opacity-25 grayscale'}>
          ⭐
        </span>
      ))}
    </span>
  )
}

export function BigButton({
  children,
  onClick,
  color = 'bg-orange-500',
  className = '',
  disabled,
}: {
  children: React.ReactNode
  onClick?: () => void
  color?: string
  className?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        sfx.tap()
        onClick?.()
      }}
      className={`min-h-14 w-full rounded-2xl ${color} px-5 text-lg font-bold text-white shadow-[0_4px_0_rgba(0,0,0,0.2)] active:translate-y-1 active:shadow-none transition disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  )
}
