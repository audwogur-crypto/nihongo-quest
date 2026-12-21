import { useState } from 'react'
import { itemsById, itemsByScript, SCRIPT_LABEL, speechOf } from '../data'
import type { Item, Script } from '../types/content'
import { useSave } from '../store/useSave'
import { MASTERED_BOX } from '../engine/srs'
import { expToNext } from '../engine/battle'
import { speak } from '../audio/speech'
import { Bar } from '../components/ui'

const BASIC_ROWS = ['a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa']
const DAKU_ROWS = ['ga', 'za', 'da', 'ba', 'pa']
const YOON_ROWS = ['kya', 'sha', 'cha', 'nya', 'hya', 'mya', 'rya', 'gya', 'ja', 'bya', 'pya']
/** 50음도 빈칸 맞추기 */
const LAYOUT: Record<string, (string | null)[]> = {
  ya: ['ya', null, 'yu', null, 'yo'],
  wa: ['wa', null, null, null, 'wo'],
}

export default function Stats() {
  const player = useSave((s) => s.player)
  const stats = useSave((s) => s.stats)
  const srs = useSave((s) => s.srs)
  const streak = useSave((s) => s.streak)
  const rate = useSave((s) => s.settings.rate)
  const [tab, setTab] = useState<Script>('hira')

  const isMastered = (id: string) => (srs[id]?.box ?? 0) >= MASTERED_BOX
  const kana = [...itemsByScript.hira, ...itemsByScript.kata]
  const masteredKana = kana.filter((k) => isMastered(k.id)).length
  const masteredWords = itemsByScript.word.filter((k) => isMastered(k.id)).length
  const masteredKanji = itemsByScript.kanji.filter((k) => isMastered(k.id)).length
  const masteredGrammar = itemsByScript.grammar.filter((k) => isMastered(k.id)).length
  const accuracy = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : 0
  const list = itemsByScript[tab]
  const prefix = tab === 'hira' ? 'h' : 'k'

  const color = (id: string) => {
    const card = srs[id]
    if (!card) return 'bg-white text-slate-400'
    if (card.box >= MASTERED_BOX) return 'bg-emerald-400 text-white'
    if (card.correct > 0 && card.box > 0) return 'bg-amber-200 text-amber-900'
    return 'bg-rose-200 text-rose-900'
  }

  const cell = (k: Item | undefined, key: string) => {
    if (!k) return <div key={key} />
    return (
      <button key={key} type="button" onClick={() => speak(speechOf(k), rate)} className={`flex aspect-square flex-col items-center justify-center rounded-xl shadow-sm active:scale-90 ${color(k.id)}`}>
        <span className={`jp leading-none ${k.jp.length > 1 ? 'text-xl' : 'text-2xl'}`}>{k.jp}</span>
        <span className="text-[11px] font-bold">{k.ko}</span>
      </button>
    )
  }
  const rowsOf = (rows: string[], cols: number) => (
    <div className="space-y-1.5">
      {rows.map((row) => {
        const ids = LAYOUT[row]?.map((r) => (r ? `${prefix}-${r}` : null))
        const items = ids ? ids.map((id) => (id ? itemsById.get(id) : undefined)) : list.filter((k) => k.row === row)
        return (
          <div key={row} className={`grid gap-1.5 ${cols === 5 ? 'grid-cols-5' : 'grid-cols-5'}`}>
            {items.map((k, i) => cell(k, `${row}${i}`))}
          </div>
        )
      })}
    </div>
  )

  return (
    <div className="px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))]">
      <h1 className="text-2xl font-black text-slate-800">내 기록</h1>
      <div className="mt-4 rounded-3xl bg-white p-4 shadow-md">
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-black text-violet-600">Lv.{player.level}</span>
          <span className="text-sm text-slate-500">
            {player.exp}/{expToNext(player.level)} EXP
          </span>
        </div>
        <Bar value={player.exp} max={expToNext(player.level)} color="bg-violet-500" className="mt-2" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <StatCard label="정답률" value={`${accuracy}%`} sub={`${stats.correct}/${stats.answered}문제`} />
        <StatCard label="외운 글자" value={`${masteredKana}/${kana.length}`} sub={`단어 ${masteredWords}/${itemsByScript.word.length} · 한자 ${masteredKanji}/${itemsByScript.kanji.length}`} />
        <StatCard label="연속 접속" value={`🔥 ${streak.current}일`} sub={`최고 ${streak.best}일`} />
        <StatCard label="코인" value={`🪙 ${player.coins}`} sub={`문법 ${masteredGrammar}/${itemsByScript.grammar.length}문제 외움`} />
      </div>

      <div className="mt-6 flex gap-2">
        {(['hira', 'kata', 'word', 'kanji'] as Script[]).map((s) => (
          <button key={s} type="button" onClick={() => setTab(s)} className={`min-h-10 flex-1 rounded-full text-sm font-bold ${tab === s ? 'bg-orange-500 text-white' : 'bg-white text-slate-500 shadow-sm'}`}>
            {SCRIPT_LABEL[s]}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">누르면 발음을 들려줘요 · 🟩 외움 🟨 익히는 중 🟥 복습 필요 ⬜ 아직</p>

      {tab === 'kanji' ? (
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {list.map((k) => (
            <button key={k.id} type="button" onClick={() => speak(speechOf(k), rate)} className={`flex aspect-square flex-col items-center justify-center rounded-xl shadow-sm active:scale-90 ${color(k.id)}`}>
              <span className="jp text-2xl leading-none">{k.jp}</span>
              <span className="text-[10px] font-bold">{k.meaning}</span>
            </button>
          ))}
        </div>
      ) : tab === 'word' ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {list.map((w) => (
            <button key={w.id} type="button" onClick={() => speak(speechOf(w), rate)} className={`rounded-xl p-2 text-left shadow-sm active:scale-95 ${color(w.id)}`}>
              <div className="jp text-lg leading-tight">
                {w.jp} {w.kanji && <span className="text-xs opacity-60">{w.kanji}</span>}
              </div>
              <div className="text-xs font-bold">
                [{w.ko}] {w.meaning}
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-3 space-y-5">
          {rowsOf(BASIC_ROWS, 5)}
          <div className="grid grid-cols-5 gap-1.5">{cell(itemsById.get(`${prefix}-n`), 'n')}</div>
          <h3 className="text-sm font-bold text-slate-600">탁음 · 반탁음</h3>
          {rowsOf(DAKU_ROWS, 5)}
          <h3 className="text-sm font-bold text-slate-600">요음</h3>
          <div className="grid grid-cols-3 gap-1.5">{list.filter((k) => YOON_ROWS.includes(k.row ?? '')).map((k) => cell(k, k.id))}</div>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-400">‘외운’ 항목은 날짜를 두고 다시 맞힌 것이에요 (간격 반복 2단계 이상).</p>
    </div>
  )
}

function StatCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-md">
      <div className="text-xs font-bold text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-black text-slate-800">{value}</div>
      <div className="text-xs text-slate-400">{sub}</div>
    </div>
  )
}
