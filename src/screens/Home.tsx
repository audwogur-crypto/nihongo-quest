import { useState } from 'react'
import { getItem, grammar, isStageUnlocked, isWorldUnlocked, speechOf, worlds } from '../data'
import type { Item, Stage } from '../types/content'
import { useSave } from '../store/useSave'
import { expToNext } from '../engine/battle'
import { dueItems } from '../engine/review'
import { Monster } from '../components/Characters'
import { PlayerHero as Hero } from '../components/PlayerHero'
import { Bar, BigButton, SpeakerButton, Stars } from '../components/ui'

const WORLD_STYLE: Record<string, { card: string; path: string }> = {
  w1: { card: 'from-amber-200 to-orange-200', path: 'border-orange-200' },
  w2: { card: 'from-emerald-200 to-lime-200', path: 'border-emerald-300' },
  w3: { card: 'from-sky-200 to-cyan-200', path: 'border-sky-300' },
  w4: { card: 'from-rose-200 to-red-200', path: 'border-rose-300' },
  w5: { card: 'from-indigo-200 to-violet-200', path: 'border-indigo-300' },
}

export default function Home({ onPlay, onReview, onOpenReviewTab }: { onPlay: (stageId: string) => void; onReview: (items: Item[], title: string) => void; onOpenReviewTab: () => void }) {
  const player = useSave((s) => s.player)
  const streak = useSave((s) => s.streak)
  const stages = useSave((s) => s.stages)
  const srs = useSave((s) => s.srs)
  const [selected, setSelected] = useState<Stage | null>(null)
  const freeMode = useSave((s) => s.settings.freeMode)
  const cleared = (id: string) => freeMode || !!stages[id]?.cleared
  const due = dueItems(srs)

  return (
    <div className="pb-28">
      {/* 상단 프로필 */}
      <header className="sticky top-0 z-10 bg-orange-50/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-white p-0.5 shadow">
            <Hero size={52} />
          </div>
          <div className="flex-1">
            <div className="flex items-baseline justify-between">
              <span className="text-lg font-black text-slate-800">Lv.{player.level}</span>
              <span className="text-xs text-slate-500">
                {player.exp}/{expToNext(player.level)} EXP
              </span>
            </div>
            <Bar value={player.exp} max={expToNext(player.level)} color="bg-violet-500" />
          </div>
        </div>
        <div className="mt-2 flex gap-2 text-sm font-bold">
          <span className="rounded-full bg-white px-3 py-1 text-orange-600 shadow-sm">🔥 {streak.current}일 연속</span>
          <span className="rounded-full bg-white px-3 py-1 text-yellow-700 shadow-sm">🪙 {player.coins}</span>
        </div>
      </header>

      {/* 오늘의 복습 */}
      <div className="mx-4 mt-2">
        {due.length > 0 ? (
          <button
            type="button"
            onClick={() => onReview(due, '오늘의 복습')}
            className="anim-pulse-violet flex min-h-16 w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-violet-500 to-sky-500 px-4 text-left text-white shadow-md active:scale-[0.98]"
          >
            <span className="text-3xl">📚</span>
            <span className="flex-1">
              <span className="block text-lg font-black">오늘의 복습</span>
              <span className="block text-sm opacity-90">잊기 전에 다시 볼 항목 {due.length}개</span>
            </span>
            <span className="rounded-full bg-white px-3 py-1 text-lg font-black text-violet-600">{due.length}</span>
          </button>
        ) : (
          <button type="button" onClick={onOpenReviewTab} className="flex min-h-12 w-full items-center gap-3 rounded-2xl bg-white px-4 text-left text-sm text-slate-500 shadow-sm">
            <span className="text-xl">✅</span> 오늘 복습할 항목을 모두 끝냈어요
          </button>
        )}
      </div>

      {worlds.map((world, wi) => {
        const clearedCount = world.stages.filter((s) => stages[s.id]?.cleared).length
        const worldOpen = isWorldUnlocked(wi, cleared)
        const style = WORLD_STYLE[world.id] ?? WORLD_STYLE.w1
        let battleNo = 0
        return (
          <section key={world.id} className="mx-4 mt-4">
            <div className={`rounded-3xl p-4 shadow-md ${worldOpen ? `bg-gradient-to-br ${style.card}` : 'bg-slate-200'}`}>
              <div className="flex items-center gap-3">
                <span className={`text-4xl ${worldOpen ? '' : 'opacity-60 grayscale'}`}>{world.emoji}</span>
                <div className="flex-1">
                  <div className="text-xs font-bold text-slate-500">WORLD {wi + 1}</div>
                  <div className="text-xl font-black text-slate-800">{world.name}</div>
                </div>
                {worldOpen ? (
                  <span className="text-sm font-bold text-slate-700">
                    {clearedCount}/{world.stages.length}
                  </span>
                ) : (
                  <span className="whitespace-pre-line text-right text-xs font-bold text-slate-500">{world.available ? `🔒 ${worlds[wi - 1]?.name} 보스를\n이기면 열려요` : '준비 중'}</span>
                )}
              </div>
            </div>

            {worldOpen && (
              <div className="relative mt-4 flex flex-col gap-5 pb-2">
                <div className={`absolute bottom-6 left-1/2 top-6 -translate-x-1/2 border-l-4 border-dashed ${style.path}`} />
                {world.stages.map((stage, i) => {
                  const unlocked = isStageUnlocked(world, i, cleared)
                  const rec = stages[stage.id]
                  const offset = ['translate-x-0', 'translate-x-16', 'translate-x-0', '-translate-x-16'][i % 4]
                  const boss = stage.kind === 'boss'
                  const bonus = stage.kind === 'match'
                  if (!bonus && !boss) battleNo++
                  return (
                    <div key={stage.id} className={`relative flex flex-col items-center ${offset}`}>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => setSelected(stage)}
                        aria-label={stage.name}
                        className={`grid place-items-center rounded-full border-4 shadow-[0_5px_0_rgba(0,0,0,0.15)] transition active:translate-y-1 active:shadow-none ${
                          boss ? 'h-24 w-24' : bonus ? 'h-16 w-16' : 'h-20 w-20'
                        } ${
                          !unlocked
                            ? 'border-slate-300 bg-slate-200'
                            : rec?.cleared
                              ? 'border-emerald-400 bg-emerald-100'
                              : boss
                                ? 'anim-pulse border-rose-400 bg-rose-100'
                                : bonus
                                  ? 'anim-pulse border-fuchsia-400 bg-fuchsia-50'
                                  : 'anim-pulse border-orange-400 bg-white'
                        }`}
                      >
                        {!unlocked ? (
                          <span className="text-2xl">🔒</span>
                        ) : bonus ? (
                          <span className="text-3xl">🃏</span>
                        ) : (
                          <Monster kind={stage.monster ?? 'slime'} size={boss ? 70 : 56} />
                        )}
                      </button>
                      <div className="mt-1 max-w-44 truncate rounded-full bg-white/90 px-2 text-xs font-bold text-slate-700 shadow-sm">
                        {!bonus && !boss ? `${battleNo}. ` : ''}
                        {stage.name}
                      </div>
                      {rec?.cleared && <Stars n={rec.stars} size="text-sm" />}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}

      {/* 스테이지 정보 시트 */}
      {selected && (
        <div className="fixed inset-0 z-30 flex items-end bg-black/40" onClick={() => setSelected(null)}>
          <div className="anim-slideup mx-auto max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              {selected.kind === 'match' ? <span className="text-6xl">🃏</span> : <Monster kind={selected.monster ?? 'slime'} size={72} />}
              <div className="flex-1">
                <div className="text-xl font-black text-slate-800">{selected.name}</div>
                <div className="text-sm text-slate-500">{selected.kind === 'match' ? '보너스 스테이지 · 건너뛰어도 돼요' : selected.monsterName}</div>
                {stages[selected.id]?.cleared && <Stars n={stages[selected.id].stars} size="text-base" />}
              </div>
            </div>
            {selected.lesson ? (
              <div className="mt-4 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-900">
                <div className="font-bold">📜 {grammar.lessons[selected.lesson].title}</div>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                  {grammar.lessons[selected.lesson].points.slice(0, 3).map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ) : selected.kind === 'match' ? (
              <p className="mt-4 rounded-xl bg-fuchsia-50 p-3 text-sm text-fuchsia-900">카드를 뒤집어 일본어와 발음(뜻)의 짝을 맞춰요. 빠르고 적게 뒤집을수록 별이 많아요!</p>
            ) : selected.items.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {selected.items.map(getItem).map((k) => (
                  <div key={k.id} className="flex items-center gap-1 rounded-xl bg-orange-50 py-1 pl-2 pr-1">
                    <span className={`jp ${k.jp.length > 2 ? 'text-base' : 'text-2xl'}`}>{k.jp}</span>
                    <span className="text-sm font-bold text-orange-700">{k.script === 'kanji' ? k.meaning : `[${k.ko}]`}</span>
                    <SpeakerButton text={speechOf(k)} size="sm" className="ml-1" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">이 월드에서 배운 내용이 모두 섞여 나와요. 제한 시간도 더 짧아요!</p>
            )}
            {selected.review && selected.items.length > 0 && <p className="mt-2 text-xs text-slate-500">+ 지금까지 배운 글자 복습</p>}
            <BigButton
              className="mt-5"
              color={selected.kind === 'boss' ? 'bg-rose-500' : selected.kind === 'match' ? 'bg-fuchsia-500' : 'bg-orange-500'}
              onClick={() => {
                const id = selected.id
                setSelected(null)
                onPlay(id)
              }}
            >
              {selected.kind === 'match' ? '시작하기 🃏' : '전투 시작 ⚔️'}
            </BigButton>
          </div>
        </div>
      )}
    </div>
  )
}
