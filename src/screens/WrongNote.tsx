import { useState } from 'react'
import { itemsById, SCRIPT_LABEL, speechOf } from '../data'
import type { Item, Script } from '../types/content'
import { useSave } from '../store/useSave'
import { MASTERED_BOX } from '../engine/srs'
import { dueItems, formatWhen, nextDue, weakItems } from '../engine/review'
import { BigButton, SpeakerButton } from '../components/ui'
import { Confirm } from '../components/Confirm'

type Filter = 'all' | Script

export default function WrongNote({ onReview }: { onReview: (items: Item[], title: string) => void }) {
  const srs = useSave((s) => s.srs)
  const wrongNote = useSave((s) => s.wrongNote)
  const removeWrong = useSave((s) => s.removeWrong)
  const [filter, setFilter] = useState<Filter>('all')
  const [askClean, setAskClean] = useState(false)

  const now = Date.now()
  const due = dueItems(srs, now)
  const weak = weakItems(wrongNote, srs)
  const upcoming = nextDue(srs, now)

  const entries = Object.entries(wrongNote)
    .map(([id, e]) => ({ item: itemsById.get(id), e, card: srs[id] }))
    .filter((x): x is { item: Item; e: (typeof wrongNote)[string]; card: (typeof srs)[string] } => !!x.item)
    .filter((x) => filter === 'all' || x.item.script === filter)
    .sort((a, b) => b.e.lastAt - a.e.lastAt)
  const masteredIds = Object.keys(wrongNote).filter((id) => (srs[id]?.box ?? 0) >= MASTERED_BOX)

  return (
    <div className="px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))]">
      <h1 className="text-2xl font-black text-slate-800">복습</h1>

      <section className="mt-4 rounded-3xl bg-gradient-to-br from-violet-500 to-sky-500 p-4 text-white shadow-md">
        <div className="text-sm font-bold opacity-90">오늘의 복습</div>
        <div className="mt-1 text-3xl font-black">{due.length}개</div>
        <p className="text-sm opacity-90">
          {due.length > 0
            ? '잊어버리기 전에 다시 풀 때가 된 항목이에요.'
            : upcoming
              ? `지금은 없어요. 다음 복습: ${formatWhen(upcoming, now)}`
              : '배틀을 하면 복습 일정이 생겨요.'}
        </p>
        <BigButton className="mt-3" color="bg-white !text-violet-700" disabled={due.length === 0} onClick={() => onReview(due, '오늘의 복습')}>
          복습 시작 ({Math.min(due.length, 15)}문제)
        </BigButton>
      </section>

      <section className="mt-3 rounded-3xl bg-white p-4 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-slate-500">약점 집중</div>
            <div className="text-lg font-black text-slate-800">아직 못 외운 오답 {weak.length}개</div>
          </div>
          <span className="text-3xl">🎯</span>
        </div>
        <BigButton className="mt-3" color="bg-rose-500" disabled={weak.length === 0} onClick={() => onReview(weak, '약점 집중 복습')}>
          오답만 다시 풀기
        </BigButton>
      </section>

      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-800">오답노트</h2>
        {masteredIds.length > 0 && (
          <button type="button" onClick={() => setAskClean(true)} className="min-h-10 rounded-full bg-emerald-100 px-3 text-sm font-bold text-emerald-700">
            외운 것 정리 ({masteredIds.length})
          </button>
        )}
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {(['all', 'hira', 'kata', 'word', 'kanji', 'grammar'] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-bold ${filter === f ? 'bg-orange-500 text-white' : 'bg-white text-slate-500 shadow-sm'}`}
          >
            {f === 'all' ? '전체' : SCRIPT_LABEL[f]}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <p className="mt-8 text-center text-slate-400">틀린 문제가 여기에 모여요 📒</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {entries.map(({ item, e, card }) => {
            const mastered = (card?.box ?? 0) >= MASTERED_BOX
            const isDue = card && card.due <= now
            return (
              <li key={item.id} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2 shadow-sm">
                <span className={`jp min-w-14 text-center text-slate-800 ${item.script === 'grammar' ? 'max-w-40 text-base' : item.jp.length > 3 ? 'text-lg' : 'text-3xl'}`}>{item.jp}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-slate-700">
                    {item.script === 'kanji' ? `${item.reading} ` : ''}[{item.ko}] {item.meaning && <span className="text-sm font-normal text-slate-500">{item.meaning}</span>}
                  </div>
                  <div className="text-xs text-slate-400">
                    {e.count}번 틀림 ·{' '}
                    {mastered ? (
                      <span className="font-bold text-emerald-600">✅ 외웠어요</span>
                    ) : isDue ? (
                      <span className="font-bold text-rose-500">지금 복습</span>
                    ) : (
                      card && `${formatWhen(card.due, now)} 복습`
                    )}
                  </div>
                </div>
                <SpeakerButton text={speechOf(item)} size="sm" />
              </li>
            )
          })}
        </ul>
      )}

      {askClean && (
        <Confirm
          message={`외운 항목 ${masteredIds.length}개를 오답노트에서 지울까요? (복습 일정은 그대로예요)`}
          okLabel="정리"
          onOk={() => {
            removeWrong(masteredIds)
            setAskClean(false)
          }}
          onCancel={() => setAskClean(false)}
        />
      )}
    </div>
  )
}
