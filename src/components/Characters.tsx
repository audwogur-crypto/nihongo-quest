import type { MonsterKind } from '../types/content'

export interface Look {
  hat?: string
  outfit?: string
  hand?: string
}

const OUTFIT_COLOR: Record<string, [string, string]> = {
  'outfit-blue': ['#3b82f6', '#1d4ed8'],
  'outfit-red': ['#ef4444', '#b91c1c'],
  'outfit-green': ['#22c55e', '#15803d'],
  'outfit-yukata': ['#f9a8d4', '#db2777'],
  'outfit-ninja': ['#1e293b', '#0f172a'],
  'outfit-gold': ['#facc15', '#a16207'],
}

/** 플레이어 캐릭터. look으로 모자·옷·손 아이템을 바꿔 입힘 */
export function Hero({ size = 96, className = '', look = {} }: { size?: number; className?: string; look?: Look }) {
  const hat = look.hat ?? 'hat-band-red'
  const outfit = look.outfit ?? 'outfit-blue'
  const hand = look.hand ?? 'hand-none'
  const [fill, dark] = OUTFIT_COLOR[outfit] ?? OUTFIT_COLOR['outfit-blue']
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-label="플레이어">
      <ellipse cx="50" cy="94" rx="26" ry="4" fill="#000" opacity="0.12" />
      {/* 손 아이템 (몸 뒤) */}
      {hand === 'hand-sword' && <path d="M80 86 L90 46 L94 47 L84 87Z" fill="#d6a46b" stroke="#92400e" strokeWidth="1.5" />}
      {hand === 'hand-brush' && (
        <g>
          <rect x="83" y="52" width="4" height="34" rx="2" fill="#a16207" transform="rotate(12 85 69)" />
          <path d="M86 44 Q92 50 88 56 L83 55 Q81 48 86 44Z" fill="#111" />
        </g>
      )}
      {hand === 'hand-wand' && (
        <g>
          <rect x="83" y="56" width="3.5" height="30" rx="1.5" fill="#7c3aed" transform="rotate(10 85 70)" />
          <path d="M89 42 l3 7 l7 1 l-5 5 l1.5 7 l-6.5 -3.5 l-6.5 3.5 l1.5 -7 l-5 -5 l7 -1z" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
        </g>
      )}
      {/* 몸 */}
      <rect x="30" y="60" width="40" height="30" rx="14" fill={fill} stroke={dark} strokeWidth="2" />
      {outfit === 'outfit-yukata' && (
        <g>
          <path d="M42 60 L50 72 L58 60" stroke="#fff" strokeWidth="3" fill="none" />
          <rect x="31" y="74" width="38" height="6" fill="#7c3aed" />
          <circle cx="38" cy="85" r="2" fill="#fff" opacity="0.8" />
          <circle cx="62" cy="84" r="2" fill="#fff" opacity="0.8" />
        </g>
      )}
      {outfit === 'outfit-ninja' && <rect x="31" y="74" width="38" height="5" fill="#dc2626" />}
      {outfit === 'outfit-gold' && (
        <g>
          <path d="M36 64 L64 64 L60 82 L40 82Z" fill="#fde68a" stroke="#a16207" strokeWidth="1.5" />
          <circle cx="50" cy="72" r="4" fill="#ef4444" stroke="#a16207" />
        </g>
      )}
      {/* 손 */}
      <circle cx="31" cy="76" r="5" fill="#ffe1c6" />
      <circle cx="70" cy="76" r="5" fill="#ffe1c6" />
      {hand === 'hand-onigiri' && (
        <g>
          <path d="M74 58 Q77 58 79 61 L90 79 Q92 84 87 84 L61 84 Q56 84 58 79 L69 61 Q71 58 74 58Z" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="66" y="73" width="16" height="11" rx="1.5" fill="#14532d" />
          <circle cx="72" cy="66" r="0.9" fill="#cbd5e1" />
          <circle cx="76" cy="68" r="0.9" fill="#cbd5e1" />
        </g>
      )}
      {hand === 'hand-fan' && (
        <g>
          <path d="M70 76 L60 54 A24 24 0 0 1 88 58Z" fill="#f43f5e" stroke="#9f1239" strokeWidth="1.5" />
          <path d="M70 76 L68 56 M70 76 L76 55 M70 76 L83 57" stroke="#fff" strokeWidth="1" />
        </g>
      )}
      {/* 머리 */}
      {hat === 'hat-ninja' && <circle cx="50" cy="44" r="31" fill="#1e293b" />}
      <circle cx="50" cy="44" r="28" fill="#ffe1c6" />
      {hat !== 'hat-ninja' && <path d="M22 40 Q50 6 78 40 Q66 26 50 26 Q34 26 22 40Z" fill="#3f2a1d" />}
      {/* 모자 */}
      {(hat === 'hat-band-red' || hat === 'hat-band-blue') && (
        <g fill={hat === 'hat-band-red' ? '#ef4444' : '#3b82f6'}>
          <rect x="22" y="32" width="56" height="8" rx="4" />
          <path d="M76 36 l12 -6 l-4 10 z" />
        </g>
      )}
      {hat === 'hat-cap' && (
        <g>
          <path d="M22 36 Q24 12 50 12 Q76 12 78 36Z" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
          <path d="M60 34 Q80 30 92 36 Q80 40 62 38Z" fill="#c2410c" />
          <circle cx="50" cy="13" r="3" fill="#c2410c" />
        </g>
      )}
      {hat === 'hat-cat' && (
        <g>
          <path d="M24 30 L28 6 L44 20Z M76 30 L72 6 L56 20Z" fill="#fb923c" stroke="#c2410c" strokeWidth="2" strokeLinejoin="round" />
          <path d="M29 24 L30 13 L38 20Z M71 24 L70 13 L62 20Z" fill="#fecaca" />
        </g>
      )}
      {hat === 'hat-straw' && (
        <g>
          <ellipse cx="50" cy="30" rx="40" ry="9" fill="#fcd34d" stroke="#b45309" strokeWidth="2" />
          <path d="M30 30 Q30 8 50 8 Q70 8 70 30Z" fill="#fde68a" stroke="#b45309" strokeWidth="2" />
          <rect x="30" y="24" width="40" height="5" fill="#dc2626" />
        </g>
      )}
      {hat === 'hat-ninja' && (
        <g>
          <path d="M20 40 Q20 14 50 14 Q80 14 80 40 L80 42 Q50 34 20 42Z" fill="#1e293b" />
          <path d="M78 38 l12 -4 l-6 9z" fill="#1e293b" />
        </g>
      )}
      {hat === 'hat-crown' && (
        <path d="M30 30 L30 12 L40 22 L50 8 L60 22 L70 12 L70 30Z" fill="#facc15" stroke="#a16207" strokeWidth="2" strokeLinejoin="round" />
      )}
      {/* 얼굴 */}
      <circle cx="40" cy="48" r="4" fill="#222" />
      <circle cx="60" cy="48" r="4" fill="#222" />
      <circle cx="41.5" cy="46.5" r="1.3" fill="#fff" />
      <circle cx="61.5" cy="46.5" r="1.3" fill="#fff" />
      <ellipse cx="33" cy="56" rx="4" ry="2.5" fill="#fca5a5" />
      <ellipse cx="67" cy="56" rx="4" ry="2.5" fill="#fca5a5" />
      <path d="M45 57 Q50 62 55 57" stroke="#222" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}

function Eyes({ y = 50, angry = false }: { y?: number; angry?: boolean }) {
  return (
    <g>
      <circle cx="40" cy={y} r="5" fill="#fff" />
      <circle cx="60" cy={y} r="5" fill="#fff" />
      <circle cx="41" cy={y + 1} r="2.6" fill="#222" />
      <circle cx="61" cy={y + 1} r="2.6" fill="#222" />
      {angry && (
        <>
          <path d={`M33 ${y - 9} L46 ${y - 5}`} stroke="#222" strokeWidth="3" strokeLinecap="round" />
          <path d={`M67 ${y - 9} L54 ${y - 5}`} stroke="#222" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </g>
  )
}

export function Monster({ kind, size = 140, className = '' }: { kind: MonsterKind; size?: number; className?: string }) {
  const shadow = <ellipse cx="50" cy="94" rx="30" ry="4" fill="#000" opacity="0.12" />
  let body: React.ReactNode
  switch (kind) {
    case 'slime':
      body = (
        <>
          <path d="M18 88 Q14 50 50 30 Q86 50 82 88 Z" fill="#86efac" stroke="#16a34a" strokeWidth="3" />
          <ellipse cx="36" cy="50" rx="6" ry="4" fill="#fff" opacity="0.6" />
          <Eyes y={64} />
          <path d="M44 76 Q50 80 56 76" stroke="#166534" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      )
      break
    case 'mushroom':
      body = (
        <>
          <rect x="34" y="56" width="32" height="34" rx="12" fill="#fef3c7" stroke="#d97706" strokeWidth="3" />
          <path d="M12 58 Q14 18 50 16 Q86 18 88 58 Z" fill="#f87171" stroke="#b91c1c" strokeWidth="3" />
          <circle cx="32" cy="38" r="6" fill="#fff" />
          <circle cx="62" cy="30" r="7" fill="#fff" />
          <circle cx="74" cy="46" r="4" fill="#fff" />
          <Eyes y={70} />
        </>
      )
      break
    case 'bat':
      body = (
        <>
          <path d="M50 50 L8 30 Q16 50 10 66 Q24 58 30 70 Q36 60 50 64Z" fill="#7c3aed" />
          <path d="M50 50 L92 30 Q84 50 90 66 Q76 58 70 70 Q64 60 50 64Z" fill="#7c3aed" />
          <circle cx="50" cy="56" r="22" fill="#a78bfa" stroke="#5b21b6" strokeWidth="3" />
          <path d="M34 38 L38 24 L44 36Z M66 38 L62 24 L56 36Z" fill="#a78bfa" stroke="#5b21b6" strokeWidth="2" />
          <Eyes y={54} angry />
          <path d="M45 66 l3 5 l3 -5 M51 66 l3 5 l3 -5" stroke="#fff" strokeWidth="2" fill="none" />
        </>
      )
      break
    case 'ghost':
      body = (
        <>
          <path d="M22 88 L22 46 Q22 18 50 18 Q78 18 78 46 L78 88 L68 80 L58 88 L50 80 L42 88 L32 80 Z" fill="#f1f5f9" stroke="#64748b" strokeWidth="3" />
          <Eyes y={48} />
          <ellipse cx="50" cy="64" rx="6" ry="7" fill="#334155" />
          <ellipse cx="32" cy="58" rx="4" ry="2.5" fill="#fda4af" />
          <ellipse cx="68" cy="58" rx="4" ry="2.5" fill="#fda4af" />
        </>
      )
      break
    case 'tanuki':
      body = (
        <>
          <path d="M26 30 L32 14 L42 26Z M74 30 L68 14 L58 26Z" fill="#92400e" />
          <ellipse cx="50" cy="66" rx="30" ry="26" fill="#b45309" stroke="#78350f" strokeWidth="3" />
          <circle cx="50" cy="42" r="22" fill="#d97706" stroke="#78350f" strokeWidth="3" />
          <ellipse cx="40" cy="44" rx="8" ry="6" fill="#422006" />
          <ellipse cx="60" cy="44" rx="8" ry="6" fill="#422006" />
          <circle cx="41" cy="44" r="3" fill="#fff" />
          <circle cx="59" cy="44" r="3" fill="#fff" />
          <ellipse cx="50" cy="54" rx="4" ry="3" fill="#222" />
          <ellipse cx="50" cy="72" rx="16" ry="13" fill="#fde68a" />
          <rect x="34" y="12" width="32" height="6" rx="3" fill="#16a34a" transform="rotate(-8 50 15)" />
        </>
      )
      break
    case 'oni':
      body = (
        <>
          <path d="M30 26 L24 4 L40 20Z M70 26 L76 4 L60 20Z" fill="#fde68a" stroke="#a16207" strokeWidth="2" />
          <rect x="18" y="20" width="64" height="70" rx="28" fill="#ef4444" stroke="#991b1b" strokeWidth="3" />
          <path d="M22 34 Q50 14 78 34 Q68 26 50 26 Q32 26 22 34Z" fill="#1f2937" />
          <Eyes y={50} angry />
          <path d="M34 70 Q50 60 66 70 Q50 80 34 70Z" fill="#7f1d1d" />
          <path d="M38 68 l3 -6 l3 6 M56 68 l3 -6 l3 6" fill="#fff" />
          <rect x="28" y="82" width="44" height="6" rx="2" fill="#facc15" />
        </>
      )
      break
    case 'kappa':
      body = (
        <>
          <ellipse cx="50" cy="68" rx="26" ry="22" fill="#4ade80" stroke="#15803d" strokeWidth="3" />
          <ellipse cx="50" cy="72" rx="15" ry="13" fill="#fef9c3" />
          <circle cx="50" cy="42" r="22" fill="#4ade80" stroke="#15803d" strokeWidth="3" />
          <ellipse cx="50" cy="24" rx="16" ry="6" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
          <path d="M30 26 l4 -6 l4 5 l4 -6 l4 6 l4 -6 l4 6 l4 -5 l4 6" stroke="#166534" strokeWidth="3" fill="none" />
          <Eyes y={42} />
          <path d="M42 54 Q50 50 58 54 L54 58 Q50 60 46 58Z" fill="#facc15" stroke="#a16207" strokeWidth="1.5" />
        </>
      )
      break
    case 'kitsune':
      body = (
        <>
          <path d="M70 80 Q96 70 88 44 Q84 62 68 66Z" fill="#fb923c" stroke="#c2410c" strokeWidth="2.5" />
          <path d="M88 44 Q92 52 86 58 Q84 50 88 44Z" fill="#fff" />
          <ellipse cx="50" cy="72" rx="22" ry="18" fill="#fdba74" stroke="#c2410c" strokeWidth="3" />
          <path d="M24 22 L34 46 L46 34Z M76 22 L66 46 L54 34Z" fill="#fb923c" stroke="#c2410c" strokeWidth="2.5" />
          <path d="M28 30 L34 42 L40 36Z M72 30 L66 42 L60 36Z" fill="#fff7ed" />
          <path d="M28 44 Q50 26 72 44 Q66 66 50 66 Q34 66 28 44Z" fill="#fb923c" stroke="#c2410c" strokeWidth="3" />
          <path d="M40 54 Q50 64 60 54 Q56 64 50 64 Q44 64 40 54Z" fill="#fff" />
          <path d="M37 46 Q41 43 45 46 M55 46 Q59 43 63 46" stroke="#222" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <circle cx="50" cy="58" r="2.5" fill="#222" />
        </>
      )
      break
    case 'robot':
      body = (
        <>
          <line x1="50" y1="8" x2="50" y2="20" stroke="#475569" strokeWidth="3" />
          <circle cx="50" cy="8" r="4" fill="#f43f5e" />
          <rect x="22" y="20" width="56" height="40" rx="10" fill="#cbd5e1" stroke="#475569" strokeWidth="3" />
          <rect x="30" y="30" width="40" height="18" rx="6" fill="#0f172a" />
          <circle cx="41" cy="39" r="4" fill="#38bdf8" />
          <circle cx="59" cy="39" r="4" fill="#38bdf8" />
          <rect x="28" y="62" width="44" height="28" rx="8" fill="#94a3b8" stroke="#475569" strokeWidth="3" />
          <text x="50" y="82" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#0f172a">カナ</text>
          <rect x="14" y="66" width="12" height="6" rx="3" fill="#475569" />
          <rect x="74" y="66" width="12" height="6" rx="3" fill="#475569" />
        </>
      )
      break
    case 'tengu':
      body = (
        <>
          <path d="M14 70 Q8 40 30 36 L30 80Z M86 70 Q92 40 70 36 L70 80Z" fill="#1e293b" />
          <rect x="24" y="24" width="52" height="66" rx="24" fill="#dc2626" stroke="#7f1d1d" strokeWidth="3" />
          <rect x="36" y="10" width="28" height="14" rx="3" fill="#1f2937" />
          <Eyes y={44} angry />
          <path d="M46 52 L82 60 L46 62Z" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M34 72 Q50 84 66 72" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cx="50" cy="90" r="4" fill="#facc15" />
          <circle cx="40" cy="88" r="3" fill="#facc15" />
          <circle cx="60" cy="88" r="3" fill="#facc15" />
        </>
      )
      break
  }
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden>
      {shadow}
      {body}
    </svg>
  )
}
