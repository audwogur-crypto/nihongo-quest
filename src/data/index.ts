import hiraganaJson from './hiragana.json'
import katakanaJson from './katakana.json'
import vocabKatakanaJson from './vocab_katakana.json'
import vocabN5Json from './vocab_n5.json'
import kanjiN5Json from './kanji_n5.json'
import grammarJson from './grammar.json'
import confusablesJson from './confusables.json'
import shopJson from './shop.json'
import worldsJson from './worlds.json'
import type { Confusables, GrammarEntry, GrammarLesson, Item, Kana, KanjiEntry, Script, ShopItem, Stage, VocabWord, World } from '../types/content'

export const hiragana = hiraganaJson as Kana[]
export const katakana = katakanaJson as Kana[]
export const vocabKatakana = vocabKatakanaJson as VocabWord[]
export const vocabN5 = vocabN5Json as VocabWord[]
export const kanjiN5 = kanjiN5Json as KanjiEntry[]
export const grammar = grammarJson as unknown as { lessons: Record<string, GrammarLesson>; items: GrammarEntry[] }
export const confusables = confusablesJson as Confusables
export const worlds = worldsJson as World[]
export const shopItems = shopJson as ShopItem[]
export const DEFAULT_GEAR = shopItems.filter((i) => i.price === 0).map((i) => i.id)

const fromKana = (script: Script) => (k: Kana): Item => ({ id: k.id, script, jp: k.char, ko: k.ko, romaji: k.romaji, group: k.group, row: k.row })
const fromWord = (w: VocabWord): Item => ({
  id: w.id,
  script: 'word',
  jp: w.kana,
  ko: w.ko,
  meaning: w.meaning.join(', '),
  kanji: w.word !== w.kana ? w.word : undefined,
  topic: w.topic,
})

/** 가타카나 → 히라가나, 괄호 제거: 'タ(ベル)' → 'たべる' */
export function plainHira(s: string): string {
  return [...s.replace(/[()]/g, '')].map((c) => (c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 0x60) : c)).join('')
}

const fromKanji = (k: KanjiEntry): Item => {
  const all = [...k.on, ...k.kun]
  const primary = all.find((r) => r.kana === k.primary)!
  return {
    id: k.id,
    script: 'kanji',
    jp: k.kanji,
    ko: primary.ko,
    meaning: k.meaning,
    reading: k.primary,
    alt: all.map((r) => plainHira(r.kana)),
    on: k.on,
    kun: k.kun,
    examples: k.examples,
    topic: k.group,
  }
}

/** 덩어리 사이는 띄어 쓰기 (초보자용) */
export const sentenceText = (chunks: string[][]) => chunks.map((c) => c.join('')).join(' ')

const fromGrammar = (g: GrammarEntry): Item => ({
  id: g.id,
  script: 'grammar',
  jp: g.chunks ? sentenceText(g.chunks) : g.choices![0].t,
  ko: g.ko,
  meaning: g.meaning,
  topic: g.lesson,
  grammar: g,
})

export const allItems: Item[] = [
  ...hiragana.map(fromKana('hira')),
  ...katakana.map(fromKana('kata')),
  ...vocabKatakana.map(fromWord),
  ...vocabN5.map(fromWord),
  ...kanjiN5.map(fromKanji),
  ...grammar.items.map(fromGrammar),
]
export const itemsById = new Map<string, Item>(allItems.map((k) => [k.id, k]))
export const itemsByJp = new Map<string, Item>(allItems.filter((k) => k.script !== 'word').map((k) => [k.jp, k]))
export const itemsByScript: Record<Script, Item[]> = {
  hira: allItems.filter((i) => i.script === 'hira'),
  kata: allItems.filter((i) => i.script === 'kata'),
  word: allItems.filter((i) => i.script === 'word'),
  kanji: allItems.filter((i) => i.script === 'kanji'),
  grammar: allItems.filter((i) => i.script === 'grammar'),
}

/** 읽어줄 문장: 한자는 대표 읽기를 히라가나로 (TTS가 한자 한 글자를 엉뚱하게 읽지 않도록) */
export function speechOf(item: Item): string {
  if (item.script === 'kanji') return plainHira(item.reading ?? item.jp)
  if (item.script === 'grammar') return item.jp.replace(/ /g, '')
  return item.jp
}

/** 같은 글자 체계 안에서 한글 발음이 겹치는 항목 (예: お·を = [오]) → 로마자 힌트 표시 */
export const ambiguousKo = new Set<string>()
for (const list of [itemsByScript.hira, itemsByScript.kata]) {
  const seen = new Map<string, number>()
  list.forEach((i) => seen.set(i.ko, (seen.get(i.ko) ?? 0) + 1))
  list.forEach((i) => (seen.get(i.ko)! > 1 ? ambiguousKo.add(i.id) : null))
}

export const SCRIPT_LABEL: Record<Script, string> = { hira: '히라가나', kata: '가타카나', word: '단어', kanji: '한자', grammar: '문법' }

export function getItem(id: string): Item {
  const it = itemsById.get(id)
  if (!it) throw new Error(`unknown item: ${id}`)
  return it
}

export function findStage(stageId: string): { world: World; stage: Stage; index: number } | null {
  for (const world of worlds) {
    const index = world.stages.findIndex((s) => s.id === stageId)
    if (index >= 0) return { world, stage: world.stages[index], index }
  }
  return null
}

/** 이 스테이지까지 배운 항목 전체 (보기·복습 풀) */
export function knownItemsUpTo(world: World, index: number): Item[] {
  const ids = new Set<string>()
  world.stages.slice(0, index + 1).forEach((s) => s.items.forEach((id) => ids.add(id)))
  return [...ids].map(getItem)
}

/** 보너스 스테이지는 진행을 막지 않음: 직전의 '필수' 스테이지를 깼으면 열림 */
export function isStageUnlocked(world: World, index: number, cleared: (id: string) => boolean): boolean {
  for (let i = index - 1; i >= 0; i--) {
    if (world.stages[i].kind !== 'match') return cleared(world.stages[i].id)
  }
  return true
}

/** 이전 월드의 보스를 깨면 다음 월드가 열림 */
export function isWorldUnlocked(wi: number, cleared: (id: string) => boolean): boolean {
  const w = worlds[wi]
  if (!w.available) return false
  if (wi === 0) return true
  const prev = worlds[wi - 1]
  const boss = prev.stages[prev.stages.length - 1]
  return !!boss && cleared(boss.id)
}
