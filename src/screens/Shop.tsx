import { useState } from 'react'
import { shopItems } from '../data'
import { useSave } from '../store/useSave'
import { Hero, type Look } from '../components/Characters'
import { sfx } from '../audio/sfx'
import type { ShopItem, ShopSlot } from '../types/content'

const SLOTS: [ShopSlot, string, string][] = [
  ['hat', '🎩', '모자'],
  ['outfit', '👕', '옷'],
  ['hand', '🗡️', '손'],
]

export default function Shop() {
  const player = useSave((s) => s.player)
  const buyItem = useSave((s) => s.buyItem)
  const equip = useSave((s) => s.equip)
  const [slot, setSlot] = useState<ShopSlot>('hat')
  const [preview, setPreview] = useState<ShopItem | null>(null)
  const [msg, setMsg] = useState('')

  const look: Look = { ...player.equipped, ...(preview ? { [preview.slot]: preview.id } : {}) }
  const list = shopItems.filter((i) => i.slot === slot)

  const onTap = (item: ShopItem) => {
    sfx.tap()
    setMsg('')
    if (player.owned.includes(item.id)) {
      equip(item.id)
      setPreview(null)
    } else setPreview(item)
  }

  const onBuy = (item: ShopItem) => {
    if (player.level < item.level) return setMsg(`레벨 ${item.level}부터 살 수 있어요`)
    if (player.coins < item.price) return setMsg(`코인이 ${item.price - player.coins}개 부족해요`)
    if (buyItem(item.id)) {
      sfx.win()
      setPreview(null)
      setMsg(`${item.name}을(를) 샀어요! 바로 장착했어요`)
    }
  }

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-10 bg-orange-50/95 px-4 pt-4 pb-2 backdrop-blur">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black text-slate-800">🛍️ 상점</h1>
          <div className="flex gap-2 text-sm font-bold">
            <span className="rounded-full bg-white px-3 py-1 shadow-sm">Lv.{player.level}</span>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700 shadow-sm">🪙 {player.coins}</span>
          </div>
        </div>
      </header>

      <div className="mx-4 mt-2 flex flex-col items-center rounded-3xl bg-gradient-to-b from-sky-100 to-emerald-100 py-4 shadow-inner">
        <Hero size={150} look={look} className="anim-bob" />
        <div className="mt-1 min-h-6 text-center text-sm font-bold text-slate-600">
          {preview ? `미리보기: ${preview.name}` : msg || '아이템을 눌러 입어 보세요'}
        </div>
        {preview && (
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => setPreview(null)} className="min-h-12 rounded-2xl bg-white px-5 font-bold text-slate-500 shadow">
              취소
            </button>
            <button
              type="button"
              onClick={() => onBuy(preview)}
              disabled={player.level < preview.level}
              className="min-h-12 rounded-2xl bg-orange-500 px-6 font-black text-white shadow active:scale-95 disabled:bg-slate-300"
            >
              {player.level < preview.level ? `🔒 Lv.${preview.level}부터` : `🪙 ${preview.price} 구매`}
            </button>
          </div>
        )}
        {preview && msg && <div className="mt-1 text-sm font-bold text-rose-500">{msg}</div>}
      </div>

      <div className="mx-4 mt-4 flex gap-2">
        {SLOTS.map(([s, icon, label]) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setSlot(s)
              setPreview(null)
              setMsg('')
            }}
            className={`min-h-12 flex-1 rounded-2xl font-bold shadow-sm ${slot === s ? 'bg-orange-500 text-white' : 'bg-white text-slate-500'}`}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      <div className="mx-4 mt-3 grid grid-cols-3 gap-3">
        {list.map((item) => {
          const owned = player.owned.includes(item.id)
          const worn = player.equipped[item.slot] === item.id
          const locked = !owned && player.level < item.level
          const sel = preview?.id === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTap(item)}
              className={`relative flex flex-col items-center rounded-2xl bg-white p-2 shadow-sm transition active:scale-95 ${
                worn ? 'ring-4 ring-emerald-400' : sel ? 'ring-4 ring-orange-400' : ''
              }`}
            >
              <Hero size={72} look={{ ...player.equipped, [item.slot]: item.id }} className={locked ? 'opacity-40 grayscale' : ''} />
              <div className="mt-1 text-xs font-bold text-slate-700">{item.name}</div>
              <div className="text-xs font-bold">
                {worn ? (
                  <span className="text-emerald-600">착용 중</span>
                ) : owned ? (
                  <span className="text-sky-600">보유</span>
                ) : locked ? (
                  <span className="text-slate-400">🔒 Lv.{item.level}</span>
                ) : (
                  <span className="text-amber-600">🪙 {item.price}</span>
                )}
              </div>
            </button>
          )
        })}
      </div>
      <p className="mx-4 mt-4 text-center text-xs text-slate-400">코인은 스테이지 별과 보스 승리로 모을 수 있어요</p>
    </div>
  )
}
