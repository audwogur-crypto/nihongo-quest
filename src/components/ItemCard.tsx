import type { Item } from '../types/content'
import { itemsById, speechOf } from '../data'
import { speak } from '../audio/speech'
import { useSave } from '../store/useSave'

/** 배우기 화면 카드: 일본어 + [한글 발음] (+ 뜻). 누르면 읽어줌 */
export function LearnCard({ item }: { item: Item }) {
  const rate = useSave((s) => s.settings.rate)
  if (item.script === 'kanji') return <KanjiCard item={item} />
  const word = item.script === 'word'
  return (
    <button
      type="button"
      onClick={() => speak(speechOf(item), rate)}
      className={`flex flex-col items-center justify-center rounded-2xl bg-white p-2 shadow-md transition active:scale-95 ${word ? 'min-h-28' : 'aspect-square'}`}
    >
      {item.kanji && <span className="jp text-xs text-slate-400">{item.kanji}</span>}
      <span className={`jp leading-tight text-slate-800 ${word ? (item.jp.length > 6 ? 'text-lg' : 'text-2xl') : item.jp.length > 1 ? 'text-4xl' : 'text-5xl'}`}>{item.jp}</span>
      <span className="mt-1 text-lg font-bold text-orange-600">[{item.ko}]</span>
      {word ? <span className="text-center text-sm leading-tight text-slate-600">{item.meaning}</span> : <span className="text-xs text-slate-400">{item.romaji}</span>}
    </button>
  )
}

/** 한자 카드: 한자 · 훈음 · 음독/훈독 · 예시 단어 */
export function KanjiCard({ item }: { item: Item }) {
  const rate = useSave((s) => s.settings.rate)
  const examples = (item.examples ?? []).map((id) => itemsById.get(id)).filter((x): x is Item => !!x)
  return (
    <div className="col-span-full flex gap-3 rounded-2xl bg-white p-3 shadow-md">
      <button type="button" onClick={() => speak(speechOf(item), rate)} className="flex w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-amber-50 active:scale-95">
        <span className="jp text-5xl leading-none text-slate-800">{item.jp}</span>
        <span className="mt-1 text-sm font-bold text-orange-600">{item.meaning}</span>
      </button>
      <div className="min-w-0 flex-1 text-sm">
        {(item.on?.length ?? 0) > 0 && (
          <div>
            <span className="mr-1 rounded bg-sky-100 px-1 text-xs font-bold text-sky-700">음</span>
            {item.on!.map((r) => `${r.kana} [${r.ko}]`).join(' · ')}
          </div>
        )}
        {(item.kun?.length ?? 0) > 0 && (
          <div className="mt-0.5">
            <span className="mr-1 rounded bg-emerald-100 px-1 text-xs font-bold text-emerald-700">훈</span>
            {item.kun!.map((r) => `${r.kana} [${r.ko}]`).join(' · ')}
          </div>
        )}
        <div className="mt-1.5 flex flex-wrap gap-1">
          {examples.map((w) => (
            <button key={w.id} type="button" onClick={() => speak(speechOf(w), rate)} className="rounded-lg bg-slate-100 px-2 py-1 text-left active:scale-95">
              <span className="jp font-bold text-slate-800">{w.kanji ?? w.jp}</span>{' '}
              <span className="text-xs text-slate-500">
                {w.jp} [{w.ko}] {w.meaning}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
