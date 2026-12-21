import { useEffect, useState } from 'react'
import { useSave } from './store/useSave'
import { findStage } from './data'
import type { Item } from './types/content'
import { reviewSetup, stageSetup, type BattleSetup } from './engine/sessions'
import Home from './screens/Home'
import Battle from './screens/Battle'
import Match from './screens/Match'
import WrongNote from './screens/WrongNote'
import Stats from './screens/Stats'
import Settings from './screens/Settings'
import Shop from './screens/Shop'

type Tab = 'home' | 'review' | 'shop' | 'stats' | 'settings'
type Screen = { name: Tab } | { name: 'battle'; setup: BattleSetup; key: number; back: Tab } | { name: 'match'; stageId: string; key: number }

const TABS: [Tab, string, string][] = [
  ['home', '🗺️', '지도'],
  ['review', '📚', '복습'],
  ['shop', '🛍️', '상점'],
  ['stats', '📊', '내 기록'],
  ['settings', '⚙️', '설정'],
]

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const touchStreak = useSave((s) => s.touchStreak)
  useEffect(() => {
    touchStreak()
  }, [touchStreak])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen.name])

  const playStage = (stageId: string) => {
    const found = findStage(stageId)
    if (!found) return
    if (found.stage.kind === 'match') setScreen({ name: 'match', stageId, key: Date.now() })
    else setScreen({ name: 'battle', setup: stageSetup(stageId), key: Date.now(), back: 'home' })
  }
  const startReview = (back: Tab) => (items: Item[], title: string) =>
    setScreen({ name: 'battle', setup: reviewSetup(items, title, Object.keys(useSave.getState().srs)), key: Date.now(), back })

  if (screen.name === 'battle') {
    return (
      <div className="mx-auto max-w-md">
        <Battle key={screen.key} setup={screen.setup} onExit={() => setScreen({ name: screen.back })} onNext={playStage} />
      </div>
    )
  }
  if (screen.name === 'match') {
    return (
      <div className="mx-auto max-w-md">
        <Match key={screen.key} stageId={screen.stageId} onExit={() => setScreen({ name: 'home' })} onNext={playStage} />
      </div>
    )
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-orange-50">
      {screen.name === 'home' && <Home onPlay={playStage} onReview={startReview('home')} onOpenReviewTab={() => setScreen({ name: 'review' })} />}
      {screen.name === 'review' && <WrongNote onReview={startReview('review')} />}
      {screen.name === 'shop' && <Shop />}
      {screen.name === 'stats' && <Stats />}
      {screen.name === 'settings' && <Settings />}
      <nav className="fixed bottom-0 left-1/2 z-20 flex w-full max-w-md -translate-x-1/2 border-t border-orange-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        {TABS.map(([name, icon, label]) => (
          <button
            key={name}
            type="button"
            onClick={() => setScreen({ name })}
            className={`flex min-h-16 flex-1 flex-col items-center justify-center text-xs font-bold ${screen.name === name ? 'text-orange-600' : 'text-slate-400'}`}
          >
            <span className="text-2xl">{icon}</span>
            {label}
          </button>
        ))}
      </nav>
    </div>
  )
}
