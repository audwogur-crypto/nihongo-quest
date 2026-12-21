import type { Item } from '../types/content'
import { shuffle } from './random'

export interface MatchCard {
  key: string
  itemId: string
  side: 'jp' | 'ko'
  label: string
  sub?: string
}

/** 짝 고르기: 일본어·뜻(발음)이 서로 겹치지 않게 */
export function pickPairs(pool: Item[], n: number): Item[] {
  const out: Item[] = []
  const back = (i: Item) => (i.script === 'word' || i.script === 'kanji' ? i.meaning : i.ko)
  for (const it of shuffle(pool)) {
    if (out.length >= n) break
    if (out.some((o) => o.jp === it.jp || back(o) === back(it))) continue
    out.push(it)
  }
  return out
}

export function buildCards(pairs: Item[]): MatchCard[] {
  const cards: MatchCard[] = []
  for (const it of pairs) {
    cards.push({ key: `${it.id}-jp`, itemId: it.id, side: 'jp', label: it.jp })
    if (it.script === 'word' || it.script === 'kanji') cards.push({ key: `${it.id}-ko`, itemId: it.id, side: 'ko', label: it.meaning ?? '' })
    else cards.push({ key: `${it.id}-ko`, itemId: it.id, side: 'ko', label: `[${it.ko}]` })
  }
  return shuffle(cards)
}

/** 시도 = 카드 두 장을 뒤집은 횟수. 시간·시도로 별 1~3개 */
export function matchStars(attempts: number, pairs: number, seconds: number): 1 | 2 | 3 {
  if (attempts <= Math.ceil(pairs * 1.5) && seconds <= pairs * 10) return 3
  if (attempts <= Math.ceil(pairs * 2.5) && seconds <= pairs * 20) return 2
  return 1
}
