import { confusables, itemsById, itemsByJp, itemsByScript, plainHira } from '../data'
import type { Item, QuestionType } from '../types/content'
import { pick, shuffle } from './random'

export interface Question {
  key: string
  type: QuestionType
  item: Item
  /** 보기 4개 (정답 포함, 섞인 상태) */
  choices: Item[]
  /** 정답 보기의 id (보통 item.id, 문법 보기는 '<id>#0') */
  answerId: string
  /** 순서 맞추기: 섞인 토큰 */
  tokens?: { key: string; t: string }[]
}

export const WORD_TYPES: QuestionType[] = ['word2meaning', 'meaning2word', 'listen2word', 'listen2meaning']
export const KANA_TYPES: QuestionType[] = ['char2sound', 'sound2char', 'listen2char']
export const KANJI_TYPES: QuestionType[] = ['kanji2meaning', 'meaning2kanji', 'kanji2reading', 'listen2kanji']
export const isListen = (t: QuestionType) => t.startsWith('listen')

export function familyOf(item: Item): QuestionType[] {
  if (item.script === 'grammar') {
    const g = item.grammar!
    const own: QuestionType = g.type === 'fill' ? 'gfill' : g.type === 'order' ? 'gorder' : 'gform'
    // 문장 문제는 '듣고 뜻 고르기'도 가능
    return g.type === 'form' ? [own] : [own, own, 'listen2sentence']
  }
  return item.script === 'word' ? WORD_TYPES : item.script === 'kanji' ? KANJI_TYPES : KANA_TYPES
}

/** 보기 버튼에 보이는 값 */
export function choiceLabel(type: QuestionType, k: Item): string {
  switch (type) {
    case 'char2sound':
      return k.ko
    case 'word2meaning':
    case 'listen2meaning':
    case 'kanji2meaning':
    case 'listen2sentence':
      return k.meaning ?? ''
    case 'kanji2reading':
      return k.reading ?? ''
    default:
      return k.jp
  }
}

/** 문제에 보이는(들리는) 값: 이게 같으면 정답이 두 개가 됨 */
function promptKey(type: QuestionType, k: Item): string {
  switch (type) {
    case 'char2sound':
    case 'word2meaning':
    case 'kanji2meaning':
    case 'kanji2reading':
      return k.jp
    case 'meaning2word':
    case 'meaning2kanji':
      return k.meaning ?? ''
    case 'listen2kanji':
      return plainHira(k.reading ?? '')
    default:
      return k.ko // 발음 표기·소리
  }
}

/** 한자: 읽기가 겹치면 정답이 두 개가 될 수 있음 (九·休 = きゅう) */
function kanjiClash(type: QuestionType, answer: Item, k: Item): boolean {
  if (answer.script !== 'kanji') return false
  if (type === 'kanji2reading') return (answer.alt ?? []).includes(plainHira(k.reading ?? ''))
  if (type === 'listen2kanji') return (k.alt ?? []).includes(plainHira(answer.reading ?? ''))
  return false
}

function sameScript(item: Item, list: (Item | undefined)[]): Item[] {
  return list.filter((k): k is Item => !!k && k.script === item.script)
}

function shapeConfusables(item: Item): Item[] {
  return sameScript(
    item,
    confusables.shape.filter((g) => g.includes(item.jp)).flat().map((c) => itemsByJp.get(c)),
  )
}

function soundConfusables(item: Item): Item[] {
  return sameScript(
    item,
    confusables.sound.filter((g) => g.includes(item.id)).flat().map((id) => itemsById.get(id)),
  )
}

function confusablesFor(item: Item, type: QuestionType): Item[] {
  switch (type) {
    case 'char2sound':
      return [...shapeConfusables(item), ...soundConfusables(item)]
    case 'sound2char':
      return shapeConfusables(item)
    case 'listen2char':
      return [...soundConfusables(item), ...shapeConfusables(item)]
    default:
      // 한자: 모양이 비슷한 한자 / 단어: 같은 주제의 단어
      return item.script === 'kanji' ? shapeConfusables(item) : []
  }
}

/**
 * 오답 보기 3개.
 * 1) 헷갈림 묶음에서 최대 2개  2) 이미 배운 항목에서  3) 같은 글자 체계 전체에서
 * 정답과 보기·문제 값이 같은 항목(예: お/を = [오])은 제외.
 */
export function pickDistractors(answer: Item, type: QuestionType, known: Item[]): Item[] {
  const chosen: Item[] = []
  const label = (k: Item) => choiceLabel(type, k)
  const ok = (k: Item) =>
    k.id !== answer.id &&
    k.script === answer.script &&
    label(k) !== label(answer) &&
    promptKey(type, k) !== promptKey(type, answer) &&
    !kanjiClash(type, answer, k) &&
    !chosen.some((c) => c.id === k.id || label(c) === label(k))

  for (const k of shuffle(confusablesFor(answer, type))) {
    if (chosen.length >= 2) break
    if (ok(k)) chosen.push(k)
  }
  if (answer.script === 'word' && answer.topic) {
    // 같은 주제(음식끼리, 요일끼리…)에서 1개 더: 헷갈리게
    for (const k of shuffle(known.filter((x) => x.topic === answer.topic))) {
      if (chosen.length >= 2) break
      if (ok(k)) chosen.push(k)
    }
  }
  for (const pool of [known, itemsByScript[answer.script]]) {
    for (const k of shuffle(pool)) {
      if (chosen.length >= 3) break
      if (ok(k)) chosen.push(k)
    }
  }
  return chosen
}

let seq = 0
export function makeQuestion(item: Item, type: QuestionType, known: Item[]): Question {
  const key = `q${++seq}`
  const g = item.grammar
  if (g && (type === 'gfill' || type === 'gform')) {
    // 문법 보기는 직접 고른 것 (자동으로 고르면 '맞는 오답'이 생길 수 있음)
    const choices = g.choices!.map((c, i): Item => ({ id: `${item.id}#${i}`, script: 'grammar', jp: c.t, ko: c.ko }))
    return { key, type, item, choices: shuffle(choices), answerId: `${item.id}#0` }
  }
  if (g && type === 'gorder') {
    const tokens = g.chunks!.flat().map((t, i) => ({ key: `${key}-${i}`, t }))
    let mixed = shuffle(tokens)
    for (let i = 0; i < 5 && isCorrectOrder(g.chunks!, mixed.map((x) => x.t)); i++) mixed = shuffle(tokens)
    return { key, type, item, choices: [], answerId: item.id, tokens: mixed }
  }
  return { key, type, item, choices: shuffle([item, ...pickDistractors(item, type, known)]), answerId: item.id }
}

/**
 * 순서 맞추기 채점: 덩어리(문절) 안의 순서는 그대로, 서술어(마지막 덩어리)는 맨 끝.
 * 나머지 덩어리의 순서는 자유 (일본어는 시간·장소 순서가 바뀌어도 맞는 문장).
 */
export function isCorrectOrder(chunks: string[][], answer: string[]): boolean {
  const last = chunks[chunks.length - 1]
  if (answer.length !== chunks.flat().length) return false
  if (answer.slice(answer.length - last.length).join('|') !== last.join('|')) return false
  const rest = answer.slice(0, answer.length - last.length)
  const pool = chunks.slice(0, -1)
  const fit = (pos: number, used: boolean[]): boolean => {
    if (pos === rest.length) return used.every(Boolean)
    return pool.some((c, i) => !used[i] && c.every((t, j) => rest[pos + j] === t) && fit(pos + c.length, used.map((u, k) => u || k === i)))
  }
  return fit(0, pool.map(() => false))
}

/**
 * 출제 순서.
 * - 복습 풀이 없으면: 새 항목을 한 번씩 섞어서
 * - 복습 풀이 있으면: 새 항목 2번씩 + 나머지는 복습 풀에서
 */
export function buildDeck(focus: Item[], reviewPool: Item[], count: number): Item[] {
  let deck: Item[]
  if (reviewPool.length === 0) {
    deck = shuffle(focus)
    while (deck.length < count) deck.push(...shuffle(focus))
    deck = deck.slice(0, Math.max(count, focus.length))
  } else {
    const twice = [...focus, ...focus]
    const rest = shuffle(reviewPool.filter((k) => !focus.includes(k)))
    deck = shuffle([...twice, ...rest.slice(0, Math.max(0, count - twice.length))])
  }
  return avoidRepeats(deck)
}

export function avoidRepeats(deck: Item[]): Item[] {
  const d = [...deck]
  for (let i = 1; i < d.length; i++) {
    if (d[i].id === d[i - 1].id) {
      const j = d.findIndex((k, idx) => idx > i && k.id !== d[i].id)
      if (j > 0) [d[i], d[j]] = [d[j], d[i]]
    }
  }
  return d
}

/** 항목 종류(글자/단어)에 맞는 문제 형식 고르기. 일본어 음성이 없으면 듣기 제외 */
export function pickType(types: QuestionType[], item: Item, canListen: boolean, prev?: QuestionType): QuestionType {
  const family = familyOf(item)
  let usable = (types.length ? types : family).filter((t) => family.includes(t) && (canListen || !isListen(t)))
  if (usable.length === 0) usable = [family[0]]
  if (usable.length > 1 && prev && Math.random() < 0.6) {
    const other = usable.filter((t) => t !== prev)
    if (other.length) return pick(other)
  }
  return pick(usable)
}
