import { useEffect, useMemo, useRef, useState } from 'react'
import { ambiguousKo, grammar, itemsById, sentenceText, speechOf } from '../data'
import type { Item, QuestionType } from '../types/content'
import { buildDeck, choiceLabel, isCorrectOrder, isListen, makeQuestion, pickType, type Question } from '../engine/questionGen'
import { PLAYER_MAX_HP, damageFor, monsterMaxHp, rewardsFor, starsFor } from '../engine/battle'
import type { BattleSetup, Theme } from '../engine/sessions'
import { josa } from '../engine/korean'
import { useSave } from '../store/useSave'
import { canSpeakJapanese, speak } from '../audio/speech'
import { sfx } from '../audio/sfx'
import { Monster } from '../components/Characters'
import { PlayerHero as Hero } from '../components/PlayerHero'
import { Bar, BigButton, Hearts, SpeakerButton, Stars } from '../components/ui'
import { Confirm } from '../components/Confirm'
import { LearnCard } from '../components/ItemCard'

type Phase = 'learn' | 'intro' | 'question' | 'feedback' | 'won' | 'lost'

interface Result {
  stars: 0 | 1 | 2 | 3
  exp: number
  coins: number
  leveledUp: boolean
}

const BG: Record<Theme, string> = {
  village: 'from-sky-200 to-emerald-50',
  forest: 'from-emerald-300 to-lime-50',
  castle: 'from-indigo-200 to-amber-50',
  market: 'from-cyan-200 to-amber-50',
  temple: 'from-red-200 to-stone-100',
  boss: 'from-rose-200 to-orange-50',
  review: 'from-violet-200 to-sky-50',
}

export default function Battle({ setup, onExit, onNext }: { setup: BattleSetup; onExit: () => void; onNext?: (id: string) => void }) {
  const { focus, reviewPool, known, isBoss } = setup
  const settings = useSave((s) => s.settings)
  const record = useSave((s) => (setup.mode === 'stage' ? s.stages[setup.id] : undefined))
  const recordAnswer = useSave((s) => s.recordAnswer)
  const finishStage = useSave((s) => s.finishStage)
  const addRewards = useSave((s) => s.addRewards)

  const maxMonsterHp = useMemo(() => monsterMaxHp(setup.count), [setup])

  const [phase, setPhase] = useState<Phase>(setup.mode === 'stage' && !record?.cleared && (focus.length > 0 || !!setup.lesson) ? 'learn' : 'intro')
  const [q, setQ] = useState<Question | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [hp, setHp] = useState(PLAYER_MAX_HP)
  const [monsterHp, setMonsterHp] = useState(maxMonsterHp)
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [missed, setMissed] = useState<Item[]>([])
  const [floatDmg, setFloatDmg] = useState<{ n: number; key: number } | null>(null)
  const [monsterHit, setMonsterHit] = useState(0)
  const [heroHit, setHeroHit] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const [askExit, setAskExit] = useState(false)

  const queue = useRef<Item[]>([])
  const lastType = useRef<QuestionType | undefined>(undefined)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // 문장 문제는 읽을 시간이 더 필요해요
  const typeScale = (t?: QuestionType) => (t === 'gorder' ? 3 : t === 'gfill' || t === 'listen2sentence' ? 1.8 : t === 'gform' ? 1.5 : 1)
  const timerSec = settings.timerSec > 0 ? Math.round(settings.timerSec * setup.timerScale * typeScale(q?.type)) : 0
  const [picked, setPicked] = useState<{ key: string; t: string }[]>([])

  function nextQuestion() {
    if (queue.current.length === 0) queue.current = buildDeck(focus, reviewPool, setup.count)
    const item = queue.current.shift()!
    const type = pickType(setup.types, item, canSpeakJapanese(), lastType.current)
    lastType.current = type
    setQ(makeQuestion(item, type, known))
    setSelected(null)
    setPicked([])
    setPhase('question')
    if (isListen(type)) later(() => speak(speechOf(item), settings.rate), 350)
  }

  function start() {
    queue.current = buildDeck(focus, reviewPool, setup.count)
    nextQuestion()
  }

  function answer(choice: Item | null) {
    if (phase !== 'question' || !q) return
    if (q.type === 'gorder' && choice === null && picked.length === q.tokens!.length) return submitOrder()
    judge(choice?.id === q.answerId, choice?.id ?? '__timeout__')
  }

  function submitOrder() {
    if (!q || phase !== 'question') return
    const ok = isCorrectOrder(q.item.grammar!.chunks!, picked.map((p) => p.t))
    judge(ok, ok ? q.answerId : '__order_wrong__')
  }

  function judge(correct: boolean, selectedId: string) {
    if (phase !== 'question' || !q) return
    setSelected(selectedId)
    setPhase('feedback')
    recordAnswer(q.item.id, q.type, correct)
    if (settings.autoPlay) later(() => speak(speechOf(q.item), settings.rate), correct ? 150 : 400)

    if (correct) {
      const c = combo + 1
      const dmg = damageFor(c)
      const left = Math.max(0, monsterHp - dmg)
      setCombo(c)
      setBestCombo((b) => Math.max(b, c))
      setCorrectCount((n) => n + 1)
      setMonsterHp(left)
      setFloatDmg({ n: dmg, key: Date.now() })
      setMonsterHit((n) => n + 1)
      if (c >= 3) sfx.combo()
      else sfx.correct()
      later(() => sfx.hit(), 120)
      const wait = q.item.script === 'hira' || q.item.script === 'kata' ? 1100 : q.item.script === 'grammar' ? 2200 : 1500
      if (left <= 0) later(() => win(c), wait)
      else later(nextQuestion, wait)
    } else {
      setCombo(0)
      setHp((h) => h - 1)
      setHeroHit((n) => n + 1)
      setMissed((m) => (m.some((k) => k.id === q.item.id) ? m : [...m, q.item]))
      sfx.wrong()
      // 틀린 항목은 2~3문제 뒤에 다시 출제
      queue.current.splice(Math.min(2, queue.current.length), 0, q.item)
    }
  }

  function win(finalCombo: number) {
    const stars = starsFor(hp)
    const firstClear = setup.mode === 'stage' && !record?.cleared
    if (setup.mode === 'stage') finishStage(setup.id, stars, Math.max(bestCombo, finalCombo))
    const r = rewardsFor(correctCount + 1, stars, isBoss, firstClear)
    const { leveledUp } = addRewards(r.exp, r.coins)
    setResult({ stars, ...r, leveledUp })
    setPhase('won')
    sfx.win()
  }

  function lose() {
    if (setup.mode === 'stage') finishStage(setup.id, 0, bestCombo)
    const r = rewardsFor(correctCount, 0, isBoss, false)
    const { leveledUp } = addRewards(r.exp, 0)
    setResult({ stars: 0, exp: r.exp, coins: 0, leveledUp })
    setPhase('lost')
    sfx.lose()
  }

  function restart() {
    timers.current.forEach(clearTimeout)
    setHp(PLAYER_MAX_HP)
    setMonsterHp(maxMonsterHp)
    setCombo(0)
    setBestCombo(0)
    setCorrectCount(0)
    setMissed([])
    setResult(null)
    lastType.current = undefined
    start()
  }

  // ───────── 배우기 ─────────
  if (phase === 'learn' && setup.lesson) {
    const lesson = grammar.lessons[setup.lesson]
    return (
      <div className="flex min-h-dvh flex-col bg-indigo-50 px-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))]">
        <TopBar title={setup.title} onExit={onExit} />
        <h2 className="mt-4 text-center text-xl font-black text-indigo-900">📜 {lesson.title}</h2>
        <ul className="mt-4 space-y-2">
          {lesson.points.map((p) => (
            <li key={p} className="rounded-2xl bg-white p-3 text-[15px] leading-relaxed text-slate-700 shadow-sm">
              {p}
            </li>
          ))}
        </ul>
        {lesson.examples.length > 0 && <h3 className="mt-5 text-sm font-bold text-indigo-800">예문 (누르면 읽어줘요)</h3>}
        <div className="mt-2 space-y-2">
          {lesson.examples.map((ex) => (
            <button
              key={ex.ko}
              type="button"
              onClick={() => speak(sentenceText(ex.chunks).replace(/ /g, ''), settings.rate)}
              className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm active:scale-[0.98]"
            >
              <span className="text-2xl">🔊</span>
              <span>
                <span className="jp block text-xl text-slate-800">{sentenceText(ex.chunks)}</span>
                <span className="block text-sm font-bold text-orange-600">[{ex.ko}]</span>
                <span className="block text-sm text-slate-500">{ex.meaning}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="sticky bottom-0 mt-auto bg-indigo-50 pt-6">
          <BigButton color="bg-indigo-500" onClick={() => setPhase('intro')}>
            이해했어요! 전투 시작 ⚔️
          </BigButton>
        </div>
      </div>
    )
  }

  if (phase === 'learn') {
    const words = focus[0]?.script === 'word'
    const kanji = focus[0]?.script === 'kanji'
    return (
      <div className="flex min-h-dvh flex-col bg-amber-50 px-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))]">
        <TopBar title={setup.title} onExit={onExit} />
        <h2 className="mt-4 text-center text-xl font-bold text-amber-900">{kanji ? '새로운 한자를 배워요' : words ? '새로운 단어를 배워요' : '새로운 글자를 배워요'}</h2>
        <p className="mt-1 text-center text-sm text-amber-800/80">{kanji ? '한자를 누르면 대표 읽기를, 단어를 누르면 단어를 읽어줘요' : '카드를 누르면 소리를 들을 수 있어요'}</p>
        <div className={`mt-4 grid gap-3 ${kanji ? 'grid-cols-1' : words ? 'grid-cols-2' : focus.length > 15 ? 'grid-cols-4' : 'grid-cols-3'}`}>
          {focus.map((k) => (
            <LearnCard key={k.id} item={k} />
          ))}
        </div>
        <Tips focus={focus} />
        <div className="sticky bottom-0 mt-auto bg-amber-50 pt-6">
          <BigButton onClick={() => setPhase('intro')}>외웠어요! 전투 시작 ⚔️</BigButton>
        </div>
      </div>
    )
  }

  const answered = phase === 'feedback'
  const wasCorrect = answered && selected === q?.answerId

  return (
    <div className={`relative flex min-h-dvh flex-col bg-gradient-to-b ${BG[setup.theme]} px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]`}>
      <TopBar
        title={setup.title}
        onExit={() => (phase === 'won' || phase === 'lost' || phase === 'intro' ? onExit() : setAskExit(true))}
        right={<Hearts hp={hp} max={PLAYER_MAX_HP} />}
      />

      {/* 전투 장면 */}
      <div className="relative mt-2 h-48 shrink-0">
        <div className="absolute right-1 top-0 w-40">
          <div className="mb-1 flex items-center justify-between text-xs font-bold text-slate-700">
            <span className="truncate">{setup.monsterName}</span>
            <span>
              {monsterHp}/{maxMonsterHp}
            </span>
          </div>
          <Bar value={monsterHp} max={maxMonsterHp} color={isBoss ? 'bg-rose-500' : 'bg-red-400'} />
        </div>
        <div key={`m${monsterHit}`} className={`absolute right-4 top-7 ${monsterHit ? 'anim-hit' : ''} ${monsterHp <= 0 ? 'anim-faint' : 'anim-bob'}`}>
          <Monster kind={setup.monster} size={isBoss ? 145 : 125} />
        </div>
        {floatDmg && (
          <div key={floatDmg.key} className="anim-float pointer-events-none absolute right-16 top-10 text-3xl font-black text-yellow-500 drop-shadow-[0_2px_0_#000]">
            -{floatDmg.n}
          </div>
        )}
        <div key={`h${heroHit}`} className={`absolute bottom-0 left-2 ${heroHit ? 'anim-shake' : ''}`}>
          <Hero size={92} />
        </div>
        {combo >= 2 && (
          <div key={combo} className="anim-pop absolute bottom-24 left-24 rounded-full bg-yellow-400 px-3 py-1 text-sm font-black text-yellow-900 shadow">
            {combo} 콤보!{combo >= 5 ? ' ×2' : combo >= 3 ? ' ×1.5' : ''}
          </div>
        )}
      </div>

      {/* 문제 */}
      {q && phase !== 'intro' && (
        <div className="mt-2 flex flex-1 flex-col">
          <div className="rounded-3xl bg-white/90 p-4 text-center shadow-md">
            <Prompt q={q} answered={answered} />
            {timerSec > 0 && (
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                {phase === 'question' && (
                  <div
                    key={q.key}
                    className="anim-timer h-full rounded-full bg-gradient-to-r from-emerald-400 to-yellow-400"
                    style={{ animationDuration: `${timerSec}s` }}
                    onAnimationEnd={() => answer(null)}
                  />
                )}
              </div>
            )}
          </div>

          {q.type === 'gorder' ? (
            <OrderBoard
              q={q}
              picked={picked}
              answered={answered}
              correct={wasCorrect}
              onPick={(tok) => !answered && setPicked((p) => (p.some((x) => x.key === tok.key) ? p.filter((x) => x.key !== tok.key) : [...p, tok]))}
              onClear={() => setPicked([])}
              onSubmit={submitOrder}
            />
          ) : (
          <div className="mt-3 grid grid-cols-2 gap-3">
            {q.choices.map((c) => {
              const isAnswer = c.id === q.answerId
              const isPicked = c.id === selected
              let style = 'bg-white text-slate-800'
              if (answered && isAnswer) style = 'bg-emerald-500 text-white ring-4 ring-emerald-200'
              else if (answered && isPicked) style = 'bg-rose-500 text-white anim-shake'
              else if (answered) style = 'bg-white/60 text-slate-400'
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={answered}
                  onClick={() => answer(c)}
                  className={`flex min-h-20 flex-col items-center justify-center rounded-2xl px-2 py-2 shadow-[0_4px_0_rgba(0,0,0,0.12)] transition active:translate-y-1 active:shadow-none ${style}`}
                >
                  <ChoiceFace type={q.type} item={c} />
                  {answered && <span className="mt-1 text-sm font-semibold opacity-90">{revealText(q.type, c)}</span>}
                </button>
              )
            })}
          </div>
          )}

          {answered && !wasCorrect && (
            <div className="anim-pop mt-3 rounded-2xl bg-white p-3 shadow-lg">
              <div className="flex items-center gap-3">
                <span className={`jp text-slate-800 ${q.item.jp.length > 3 ? 'text-3xl' : 'text-5xl'}`}>{q.item.jp}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-rose-500">{selected === '__timeout__' ? '시간 초과!' : selected === '__order_wrong__' ? '순서가 달라요!' : '아쉬워요!'}</div>
                  <AnswerDetail item={q.item} />
                </div>
                <SpeakerButton text={speechOf(q.item)} />
              </div>
              <BigButton className="mt-3" color={hp <= 0 ? 'bg-slate-600' : 'bg-sky-500'} onClick={hp <= 0 ? lose : nextQuestion}>
                {hp <= 0 ? '결과 보기' : '다음 ▶'}
              </BigButton>
            </div>
          )}
          {answered && wasCorrect && (
            <div className="anim-pop mt-3 text-center">
              <div className="text-2xl font-black text-emerald-600">정답! ✨</div>
              {q.item.grammar?.note && <div className="mt-1 text-sm text-slate-600">💡 {q.item.grammar.note}</div>}
            </div>
          )}
        </div>
      )}

      {/* 등장 */}
      {phase === 'intro' && (
        <div className="mt-6 flex flex-1 flex-col items-center justify-end gap-4">
          <div className="anim-pop rounded-2xl bg-white/90 px-5 py-4 text-center shadow-md">
            <div className="text-lg font-bold text-slate-800">
              {setup.monsterName}
              {josa(setup.monsterName, '이', '가')} 나타났다!
            </div>
            <div className="mt-1 text-sm text-slate-500">
              {setup.mode === 'review'
                ? `복습할 항목 ${focus.length}개를 다시 풀어요`
                : isBoss
                  ? '이 월드에서 배운 내용이 모두 나와요'
                  : '문제를 맞히면 공격, 틀리면 하트가 줄어요'}
            </div>
            <div className="mt-1 text-xs text-slate-400">3연속 정답 ×1.5 · 5연속 ×2 데미지</div>
          </div>
          <BigButton onClick={start} color={isBoss ? 'bg-rose-500' : setup.mode === 'review' ? 'bg-violet-500' : 'bg-orange-500'}>
            싸우기 ⚔️
          </BigButton>
          {setup.mode === 'stage' && (focus.length > 0 || setup.lesson) && (
            <button type="button" onClick={() => setPhase('learn')} className="min-h-11 px-4 text-sm font-bold text-slate-600 underline">
              📖 {setup.lesson ? '문법 설명' : '배울 내용'} 다시 보기
            </button>
          )}
        </div>
      )}

      {askExit && <Confirm message="전투를 그만두고 나갈까요?" okLabel="나가기" onOk={onExit} onCancel={() => setAskExit(false)} />}

      {/* 결과 */}
      {(phase === 'won' || phase === 'lost') && result && (
        <div className="absolute inset-0 z-20 flex flex-col bg-black/50 px-4 pb-6 pt-16 backdrop-blur-sm">
          <div className="anim-pop mx-auto flex w-full max-w-md flex-1 flex-col overflow-y-auto rounded-3xl bg-white p-5 shadow-xl">
            <div className="text-center">
              <div className="text-4xl font-black text-slate-800">{phase === 'won' ? (setup.mode === 'review' ? '복습 완료! 🎉' : '승리! 🎉') : '쓰러졌다…'}</div>
              {phase === 'won' && setup.mode === 'stage' && (
                <div className="mt-2">
                  <Stars n={result.stars} size="text-4xl" />
                </div>
              )}
              <div className="mt-3 flex justify-center gap-4 text-sm text-slate-600">
                <span>정답 {correctCount}</span>
                <span>오답 {PLAYER_MAX_HP - hp}</span>
                <span>최고 콤보 {bestCombo}</span>
              </div>
              <div className="mt-3 flex justify-center gap-3 font-bold">
                <span className="rounded-full bg-violet-100 px-3 py-1 text-violet-700">EXP +{result.exp}</span>
                {result.coins > 0 && <span className="rounded-full bg-yellow-100 px-3 py-1 text-yellow-700">🪙 +{result.coins}</span>}
              </div>
              {result.leveledUp && <div className="anim-pop mt-3 text-xl font-black text-violet-600">레벨 업! Lv.{useSave.getState().player.level}</div>}
            </div>

            {missed.length > 0 && (
              <div className="mt-5">
                <div className="mb-2 text-sm font-bold text-slate-600">이번에 틀린 것 (오답노트에 저장됨)</div>
                <div className="space-y-2">
                  {missed.map((k) => (
                    <div key={k.id} className="flex items-center gap-3 rounded-xl bg-rose-50 px-3 py-2">
                      <span className="jp min-w-12 text-center text-2xl">{k.jp}</span>
                      <span className="flex-1 font-bold text-slate-700">
                        {k.script === 'kanji' ? `${k.reading} ` : ''}[{k.ko}] {k.meaning && <span className="text-sm font-normal text-slate-500">{k.meaning}</span>}
                      </span>
                      <SpeakerButton text={speechOf(k)} size="sm" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-auto space-y-3 pt-5">
              {phase === 'won' && setup.nextStageId && onNext && <BigButton onClick={() => onNext(setup.nextStageId!)}>다음 스테이지 ▶</BigButton>}
              {setup.mode === 'stage' && (
                <BigButton color="bg-sky-500" onClick={restart}>
                  {phase === 'won' ? '다시 하기' : '다시 도전'}
                </BigButton>
              )}
              <BigButton color="bg-slate-500" onClick={onExit}>
                {setup.mode === 'review' ? '돌아가기' : '지도로'}
              </BigButton>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** 답을 고른 뒤 보기 아래에 보여줄 정보 */
function revealText(type: QuestionType, k: Item): string {
  switch (type) {
    case 'char2sound':
      return k.jp
    case 'word2meaning':
    case 'listen2meaning':
      return `${k.jp} [${k.ko}]`
    case 'meaning2word':
    case 'listen2word':
      return `[${k.ko}] ${k.meaning ?? ''}`
    case 'kanji2meaning':
    case 'kanji2reading':
      return k.jp
    case 'meaning2kanji':
    case 'listen2kanji':
      return `${k.meaning} · ${k.reading}`
    case 'gfill':
    case 'gform':
      return `[${k.ko}]`
    case 'listen2sentence':
      return ''
    default:
      return `[${k.ko}]`
  }
}

/** 오답 패널: 정답 항목의 읽기·발음·뜻 */
function AnswerDetail({ item }: { item: Item }) {
  if (item.script === 'grammar') {
    const g = item.grammar!
    return (
      <div className="text-slate-800">
        <div className="jp text-lg font-bold leading-snug">{g.type === 'form' ? `${g.base} → ${g.choices![0].t}` : item.jp}</div>
        <div className="text-sm font-bold text-orange-600">[{item.ko}]</div>
        <div className="text-sm text-slate-600">{item.meaning}</div>
        {g.note && <div className="mt-1 text-xs text-slate-500">💡 {g.note}</div>}
      </div>
    )
  }
  if (item.script === 'kanji') {
    return (
      <div className="text-slate-800">
        <div className="text-xl font-bold">{item.meaning}</div>
        <div className="text-sm text-slate-600">
          {item.reading} [{item.ko}]{item.kun?.length || item.on?.length ? ` · ${[...(item.on ?? []), ...(item.kun ?? [])].filter((r) => r.kana !== item.reading).map((r) => r.kana).join(' ')}` : ''}
        </div>
        {item.examples?.[0] && <div className="text-xs text-slate-400">예: {itemsById.get(item.examples[0])?.kanji} ({itemsById.get(item.examples[0])?.jp})</div>}
      </div>
    )
  }
  return (
    <div className="text-xl font-bold text-slate-800">
      [{item.ko}] {item.meaning ? <span className="text-base text-slate-600">{item.meaning}</span> : <span className="text-sm text-slate-400">{item.romaji}</span>}
      {item.kanji && <div className="jp text-sm font-normal text-slate-400">{item.kanji}</div>}
    </div>
  )
}

function ChoiceFace({ type, item }: { type: QuestionType; item: Item }) {
  const label = choiceLabel(type, item)
  if (type === 'char2sound') return <span className="text-2xl font-bold">[{label}]</span>
  if (type === 'word2meaning' || type === 'listen2meaning' || type === 'kanji2meaning') return <span className="text-lg font-bold leading-tight">{label}</span>
  if (type === 'kanji2reading')
    return (
      <span className="flex flex-col items-center">
        <span className="jp text-2xl leading-none">{label}</span>
        <span className="text-sm font-bold opacity-70">[{item.ko}]</span>
      </span>
    )
  if (type === 'meaning2kanji' || type === 'listen2kanji') return <span className="jp text-4xl leading-none">{label}</span>
  if (type === 'listen2sentence') return <span className="text-base font-bold leading-tight">{label}</span>
  if (type === 'gfill' || type === 'gform') return <span className={`jp leading-tight ${label.length > 6 ? 'text-lg' : label.length > 2 ? 'text-2xl' : 'text-3xl'}`}>{label}</span>
  return <span className={`jp leading-none ${label.length > 4 ? 'text-xl' : label.length > 1 ? 'text-3xl' : 'text-4xl'}`}>{label}</span>
}

function Prompt({ q, answered }: { q: Question; answered: boolean }) {
  const it = q.item
  switch (q.type) {
    case 'char2sound':
      return (
        <>
          <div className="text-sm text-slate-500">이 글자는 어떻게 읽을까요?</div>
          <div className={`jp my-1 leading-tight text-slate-800 ${it.jp.length > 1 ? 'text-6xl' : 'text-7xl'}`}>{it.jp}</div>
        </>
      )
    case 'sound2char':
      return (
        <>
          <div className="text-sm text-slate-500">[{it.ko}] 소리가 나는 글자는?</div>
          <div className="prompt-ko my-2 text-5xl font-black text-orange-600">[{it.ko}]</div>
          {ambiguousKo.has(it.id) && <div className="text-sm font-bold text-slate-400">로마자: {it.romaji}</div>}
        </>
      )
    case 'gfill': {
      const g = it.grammar!
      return (
        <>
          <div className="text-sm text-slate-500">빈칸에 알맞은 말은?</div>
          <div className="jp my-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-2xl leading-snug text-slate-800">
            {g.chunks!.map((ch, ci) => (
              <span key={ci} className="whitespace-nowrap">
                {ch.map((t, ti) =>
                  g.blank![0] === ci && g.blank![1] === ti ? (
                    <span key={ti} className={`mx-0.5 inline-block min-w-10 rounded-lg border-b-4 px-1 text-center ${answered ? 'border-emerald-500 text-emerald-600' : 'border-orange-400 text-transparent'}`}>
                      {answered ? t : '？'}
                    </span>
                  ) : (
                    <span key={ti}>{t}</span>
                  ),
                )}
              </span>
            ))}
          </div>
          <div className="text-base font-bold text-orange-600">{it.meaning}</div>
          {answered && <div className="text-sm text-slate-500">[{it.ko}]</div>}
        </>
      )
    }
    case 'gform': {
      const g = it.grammar!
      return (
        <>
          <div className="text-sm text-slate-500">알맞은 모양으로 바꾸면?</div>
          <div className="jp my-1 text-4xl text-slate-800">{g.base}</div>
          <div className="text-sm text-slate-400">[{g.baseKo}]</div>
          <div className="mt-1 text-lg font-black text-orange-600">→ {g.ask}</div>
        </>
      )
    }
    case 'gorder':
      return (
        <>
          <div className="text-sm text-slate-500">단어를 눌러 문장을 만들어요</div>
          <div className="prompt-meaning my-2 text-2xl font-black text-orange-600">{it.meaning}</div>
        </>
      )
    case 'listen2sentence':
      return (
        <>
          <div className="text-sm text-slate-500">들리는 문장의 뜻은?</div>
          <div className="my-2 flex justify-center">
            <SpeakerButton text={speechOf(it)} size="lg" />
          </div>
          {answered && (
            <div className="text-sm font-bold text-slate-600">
              <span className="jp">{it.jp}</span> [{it.ko}]
            </div>
          )}
        </>
      )
    case 'listen2char':
    case 'listen2word':
    case 'listen2meaning':
    case 'listen2kanji':
      return (
        <>
          <div className="text-sm text-slate-500">
            {
              {
                listen2char: '들리는 글자를 골라요',
                listen2word: '들리는 단어를 골라요',
                listen2meaning: '들리는 단어의 뜻은?',
                listen2kanji: '이렇게 읽는 한자는?',
              }[q.type]
            }
          </div>
          <div className="my-2 flex justify-center">
            <SpeakerButton text={speechOf(it)} size="lg" />
          </div>
          {answered && (
            <div className="prompt-answer text-sm font-bold text-slate-500">
              {it.jp} [{it.ko}]
            </div>
          )}
        </>
      )
    case 'kanji2meaning':
    case 'kanji2reading':
      return (
        <>
          <div className="text-sm text-slate-500">{q.type === 'kanji2meaning' ? '이 한자의 뜻(훈음)은?' : '이 한자의 대표 읽기는?'}</div>
          <div className="prompt-jp jp my-1 text-7xl leading-tight text-slate-800">{it.jp}</div>
          {answered && (
            <div className="text-sm font-bold text-orange-600">
              {it.meaning} · {it.reading} [{it.ko}]
            </div>
          )}
        </>
      )
    case 'meaning2kanji':
      return (
        <>
          <div className="text-sm text-slate-500">이 뜻의 한자는?</div>
          <div className="prompt-meaning my-2 text-4xl font-black text-orange-600">{it.meaning}</div>
        </>
      )
    case 'word2meaning':
      return (
        <>
          <div className="text-sm text-slate-500">이 단어의 뜻은?</div>
          {it.kanji && <div className="jp text-base text-slate-400">{it.kanji}</div>}
          <div className={`prompt-jp jp my-1 leading-tight text-slate-800 ${it.jp.length > 6 ? 'text-3xl' : 'text-5xl'}`}>{it.jp}</div>
          {answered ? (
            <div className="flex items-center justify-center gap-2 text-lg font-bold text-orange-600">
              [{it.ko}] <SpeakerButton text={speechOf(it)} size="sm" />
            </div>
          ) : (
            <div className="text-sm text-slate-400">{it.script === 'word' && /[ァ-ヶ]/.test(it.jp) ? '가타카나를 읽어 보세요' : '소리 내어 읽어 보세요'}</div>
          )}
        </>
      )
    case 'meaning2word':
      return (
        <>
          <div className="text-sm text-slate-500">이 뜻의 일본어 단어는?</div>
          <div className="prompt-meaning my-2 text-4xl font-black text-orange-600">{it.meaning}</div>
          {answered && <div className="text-sm text-slate-500">[{it.ko}]</div>}
        </>
      )
  }
}

function Tips({ focus }: { focus: Item[] }) {
  const ids = new Set(focus.map((f) => f.id))
  const tips: string[] = []
  if (ids.has('h-wo') || ids.has('k-wo')) tips.push('を(ヲ)는 お(オ)와 발음이 같은 [오]예요. “~을/를” 조사로만 쓰여요.')
  if (ids.has('h-di') || ids.has('k-di')) tips.push('ぢ·づ는 じ·ず와 발음이 같아요 ([지]·[즈]). 거의 じ·ず를 써요.')
  if (focus.some((f) => f.group === 'dakuten')) tips.push('글자 오른쪽 위 점 두 개(゛)는 소리를 탁하게 해요: か[카] → が[가]')
  if (focus.some((f) => f.group === 'handakuten')) tips.push('동그라미(゜)는 は행에만 붙어요: は[하] → ぱ[파]')
  if (focus.some((f) => f.group === 'yoon')) tips.push('작게 쓴 ゃ·ゅ·ょ는 앞 글자와 합쳐 한 소리가 돼요: き+ゃ = きゃ[캬]')
  if (focus.some((f) => f.script === 'word')) tips.push('ー는 앞 소리를 길게 늘이는 표시예요 (한글 표기에서는 -). ッ은 받침 ㅅ처럼 잠깐 멈춰요.')
  if (!tips.length) return null
  return (
    <div className="mt-4 space-y-2">
      {tips.map((t) => (
        <p key={t} className="rounded-xl bg-white/70 p-3 text-sm text-amber-900">
          💡 {t}
        </p>
      ))}
    </div>
  )
}

function TopBar({ title, onExit, right }: { title: string; onExit: () => void; right?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={onExit} aria-label="나가기" className="grid h-11 w-11 place-items-center rounded-full bg-white/80 text-xl shadow-sm active:scale-90">
        ✕
      </button>
      <div className="flex-1 truncate font-bold text-slate-700">{title}</div>
      {right}
    </div>
  )
}

/** 순서 맞추기: 아래 단어 카드를 눌러 위 줄에 쌓기 (다시 누르면 빼기) */
function OrderBoard({
  q,
  picked,
  answered,
  correct,
  onPick,
  onClear,
  onSubmit,
}: {
  q: Question
  picked: { key: string; t: string }[]
  answered: boolean
  correct: boolean
  onPick: (tok: { key: string; t: string }) => void
  onClear: () => void
  onSubmit: () => void
}) {
  const g = q.item.grammar!
  const full = picked.length === q.tokens!.length
  return (
    <div className="mt-3">
      <div className={`flex min-h-16 flex-wrap items-center gap-1.5 rounded-2xl border-2 border-dashed p-2 ${answered ? (correct ? 'border-emerald-400 bg-emerald-50' : 'border-rose-400 bg-rose-50') : 'border-slate-300 bg-white/70'}`}>
        {picked.length === 0 && <span className="px-2 text-sm text-slate-400">여기에 문장이 만들어져요</span>}
        {picked.map((p) => (
          <button key={p.key} type="button" onClick={() => onPick(p)} className="jp min-h-11 rounded-xl bg-orange-500 px-3 text-xl text-white shadow active:scale-95">
            {p.t}
          </button>
        ))}
      </div>
      {answered && !correct && (
        <div className="mt-2 text-center text-sm">
          정답 예: <span className="jp font-bold text-emerald-700">{g.chunks!.flat().join(' ')}</span>
        </div>
      )}
      {!answered && (
        <>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {q.tokens!.map((tok) => {
              const used = picked.some((p) => p.key === tok.key)
              return (
                <button
                  key={tok.key}
                  type="button"
                  disabled={used}
                  onClick={() => onPick(tok)}
                  className={`jp min-h-12 rounded-xl px-4 text-xl shadow-[0_3px_0_rgba(0,0,0,0.12)] transition active:translate-y-0.5 ${used ? 'bg-slate-200 text-slate-300' : 'bg-white text-slate-800'}`}
                >
                  {tok.t}
                </button>
              )
            })}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <button type="button" onClick={onClear} className="min-h-12 rounded-2xl bg-slate-200 font-bold text-slate-600 active:scale-95">
              지우기
            </button>
            <BigButton className="col-span-2" color="bg-emerald-500" disabled={!full} onClick={onSubmit}>
              확인
            </BigButton>
          </div>
        </>
      )}
    </div>
  )
}
