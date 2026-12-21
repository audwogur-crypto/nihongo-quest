import { useEffect, useMemo, useRef, useState } from 'react'
import { findStage, getItem, knownItemsUpTo, speechOf } from '../data'
import { buildCards, matchStars, pickPairs, type MatchCard } from '../engine/match'
import { useSave } from '../store/useSave'
import { speak } from '../audio/speech'
import { sfx } from '../audio/sfx'
import { BigButton, SpeakerButton, Stars } from '../components/ui'

export default function Match({ stageId, onExit, onNext }: { stageId: string; onExit: () => void; onNext: (id: string) => void }) {
  const { world, stage, index } = findStage(stageId)!
  const rate = useSave((s) => s.settings.rate)
  const finishStage = useSave((s) => s.finishStage)
  const addRewards = useSave((s) => s.addRewards)
  const nextStage = world.stages[index + 1]

  // 직전 배틀 스테이지와 같은 종류(히라가나/가타카나/단어)로 출제
  const pool = useMemo(() => {
    const known = knownItemsUpTo(world, index)
    const prev = [...world.stages.slice(0, index)].reverse().find((s) => s.items.length > 0)
    const script = prev ? getItem(prev.items[0]).script : known[0]?.script
    return known.filter((k) => k.script === script)
  }, [world, index])

  const [round, setRound] = useState(0)
  const pairs = useMemo(() => pickPairs(pool, stage.count), [pool, stage.count, round])
  const cards = useMemo(() => buildCards(pairs), [pairs])

  const [started, setStarted] = useState(false)
  const [open, setOpen] = useState<MatchCard[]>([])
  const [matched, setMatched] = useState<Set<string>>(new Set())
  const [wrongKeys, setWrongKeys] = useState<string[]>([])
  const [attempts, setAttempts] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [result, setResult] = useState<{ stars: 1 | 2 | 3; exp: number; coins: number } | null>(null)
  const lock = useRef(false)

  useEffect(() => {
    if (!started || result) return
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [started, result])

  function tap(card: MatchCard) {
    if (lock.current || result || matched.has(card.itemId) || open.some((c) => c.key === card.key)) return
    if (card.side === 'jp') speak(speechOf(getItem(card.itemId)), rate)
    else sfx.tap()
    const next = [...open, card]
    setOpen(next)
    if (next.length < 2) return

    lock.current = true
    const n = attempts + 1
    setAttempts(n)
    const [a, b] = next
    if (a.itemId === b.itemId) {
      const m = new Set(matched).add(a.itemId)
      window.setTimeout(() => {
        sfx.correct()
        speak(speechOf(getItem(a.itemId)), rate)
        setMatched(m)
        setOpen([])
        lock.current = false
        if (m.size === pairs.length) finish(n)
      }, 250)
    } else {
      window.setTimeout(() => {
        sfx.wrong()
        setWrongKeys([a.key, b.key])
      }, 300)
      window.setTimeout(() => {
        setOpen([])
        setWrongKeys([])
        lock.current = false
      }, 1000)
    }
  }

  function finish(totalAttempts: number) {
    const stars = matchStars(totalAttempts, pairs.length, seconds)
    finishStage(stageId, stars, 0)
    const exp = 20 + stars * 5
    const coins = stars * 3
    addRewards(exp, coins)
    setResult({ stars, exp, coins })
    window.setTimeout(() => sfx.win(), 300)
  }

  function restart() {
    setRound((r) => r + 1)
    setOpen([])
    setMatched(new Set())
    setAttempts(0)
    setSeconds(0)
    setResult(null)
    setStarted(true)
  }

  const goal3 = Math.ceil(pairs.length * 1.5)

  return (
    <div className="relative flex min-h-dvh flex-col bg-gradient-to-b from-fuchsia-200 to-amber-50 px-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-2">
        <button type="button" onClick={onExit} aria-label="나가기" className="grid h-11 w-11 place-items-center rounded-full bg-white/80 text-xl shadow-sm active:scale-90">
          ✕
        </button>
        <div className="flex-1 truncate font-bold text-slate-700">{stage.name}</div>
      </div>

      <div className="mt-3 flex justify-center gap-3 text-sm font-bold">
        <span className="rounded-full bg-white px-3 py-1 text-slate-700 shadow-sm">⏱️ {seconds}초</span>
        <span className="rounded-full bg-white px-3 py-1 text-slate-700 shadow-sm">🔁 시도 {attempts}</span>
        <span className="rounded-full bg-white px-3 py-1 text-slate-700 shadow-sm">
          ✅ {matched.size}/{pairs.length}
        </span>
      </div>

      {!started ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <div className="text-6xl">🃏</div>
          <div className="anim-pop rounded-2xl bg-white/90 p-5 shadow-md">
            <div className="text-xl font-black text-slate-800">카드 짝맞추기</div>
            <p className="mt-2 text-sm text-slate-600">
              {pool[0]?.script === 'kanji' ? '한자' : '일본어'} 카드와 {pool[0]?.script === 'word' || pool[0]?.script === 'kanji' ? '뜻' : '[발음]'} 카드를 뒤집어 짝을 맞춰요.
              <br />
              시도 {goal3}번 이하 · {pairs.length * 10}초 안에 끝내면 ⭐3개!
            </p>
          </div>
          <BigButton color="bg-fuchsia-500" onClick={() => setStarted(true)}>
            시작하기
          </BigButton>
        </div>
      ) : (
        <div className="mt-4 grid flex-1 grid-cols-3 content-start gap-3">
          {cards.map((c) => {
            const isOpen = matched.has(c.itemId) || open.some((o) => o.key === c.key)
            const isMatched = matched.has(c.itemId)
            const isWrong = wrongKeys.includes(c.key)
            return (
              <button key={c.key} type="button" onClick={() => tap(c)} className="flip aspect-[3/4] w-full" aria-label={isOpen ? c.label : '뒤집힌 카드'}>
                <div className={`flip-inner ${isOpen ? 'is-open' : ''} ${isWrong ? 'anim-shake' : ''}`}>
                  <div className="flip-face flip-back rounded-2xl bg-gradient-to-br from-fuchsia-500 to-orange-400 shadow-md">
                    <span className="text-3xl text-white/90">?</span>
                  </div>
                  <div
                    className={`flip-face flip-front rounded-2xl p-1 shadow-md ${isMatched ? 'bg-emerald-100 ring-4 ring-emerald-300' : isWrong ? 'bg-rose-100' : 'bg-white'}`}
                  >
                    {c.side === 'jp' ? (
                      <span className={`jp text-slate-800 ${c.label.length > 4 ? 'text-lg' : c.label.length > 1 ? 'text-3xl' : 'text-5xl'}`}>{c.label}</span>
                    ) : (
                      <span className={`font-bold text-orange-600 ${c.label.length > 5 ? 'text-base' : 'text-2xl'}`}>{c.label}</span>
                    )}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {result && (
        <div className="absolute inset-0 z-20 flex flex-col bg-black/50 px-4 pb-6 pt-16 backdrop-blur-sm">
          <div className="anim-pop mx-auto flex w-full max-w-md flex-1 flex-col overflow-y-auto rounded-3xl bg-white p-5 shadow-xl">
            <div className="text-center">
              <div className="text-4xl font-black text-slate-800">완성! 🎉</div>
              <div className="mt-2">
                <Stars n={result.stars} size="text-4xl" />
              </div>
              <div className="mt-2 text-sm text-slate-600">
                {seconds}초 · 시도 {attempts}번
              </div>
              <div className="mt-3 flex justify-center gap-3 font-bold">
                <span className="rounded-full bg-violet-100 px-3 py-1 text-violet-700">EXP +{result.exp}</span>
                <span className="rounded-full bg-yellow-100 px-3 py-1 text-yellow-700">🪙 +{result.coins}</span>
              </div>
            </div>
            <div className="mt-5 space-y-2">
              {pairs.map((k) => (
                <div key={k.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2">
                  <span className="jp min-w-12 text-center text-2xl">{k.jp}</span>
                  <span className="flex-1 font-bold text-slate-700">
                    {k.script === 'kanji' ? `${k.reading} ` : ''}[{k.ko}] {k.meaning && <span className="text-sm font-normal text-slate-500">{k.meaning}</span>}
                  </span>
                  <SpeakerButton text={speechOf(k)} size="sm" />
                </div>
              ))}
            </div>
            <div className="mt-auto space-y-3 pt-5">
              {nextStage && <BigButton onClick={() => onNext(nextStage.id)}>다음 스테이지 ▶</BigButton>}
              <BigButton color="bg-sky-500" onClick={restart}>
                다시 하기
              </BigButton>
              <BigButton color="bg-slate-500" onClick={onExit}>
                지도로
              </BigButton>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
