/**
 * 학습 데이터 검수: npm run validate
 * - id 중복, 필수 필드, 표기 형식 (히라가나/가타카나/한글)
 * - 히라가나 ↔ 가타카나 대응 (같은 id 뒷부분 → 같은 발음)
 * - 헷갈림 묶음이 실제 글자/id를 가리키는지
 * - 월드 스테이지 항목이 존재하는지, 4지선다·짝맞추기를 만들 수 있는지
 */
import hiragana from '../src/data/hiragana.json' with { type: 'json' }
import katakana from '../src/data/katakana.json' with { type: 'json' }
import vocab from '../src/data/vocab_katakana.json' with { type: 'json' }
import vocabN5 from '../src/data/vocab_n5.json' with { type: 'json' }
import kanjiN5 from '../src/data/kanji_n5.json' with { type: 'json' }
import { kana2ko, readingKo } from './kana2ko'
import confusables from '../src/data/confusables.json' with { type: 'json' }
import worlds from '../src/data/worlds.json' with { type: 'json' }
import grammar from '../src/data/grammar.json' with { type: 'json' }
import shop from '../src/data/shop.json' with { type: 'json' }

const errors: string[] = []
const warn: string[] = []
const ids = new Map<string, { jp: string; ko: string; script: string }>()
const KO = /^[가-힣\-]+$/
/** 규칙으로 만들 수 없는 발음 (は를 [와]로 읽는 인사말) */
const KO_EXCEPTIONS: Record<string, string> = { こんにちは: '콘니치와', こんばんは: '콘반와' }
const HIRA = /^[\u3040-\u309f]+$/
const KATA = /^[\u30a0-\u30ff]+$/

function addId(id: string, jp: string, ko: string, script: string) {
  if (ids.has(id)) errors.push(`id 중복: ${id}`)
  ids.set(id, { jp, ko, script })
}

for (const [list, script, re, prefix] of [
  [hiragana, 'hira', HIRA, 'h-'],
  [katakana, 'kata', KATA, 'k-'],
] as const) {
  const chars = new Set<string>()
  for (const k of list) {
    for (const f of ['id', 'char', 'romaji', 'ko', 'row', 'group'] as const) if (!k[f]) errors.push(`${k.id}: ${f} 누락`)
    if (!k.id.startsWith(prefix)) errors.push(`${k.id}: id는 ${prefix}로 시작해야 함`)
    if (chars.has(k.char)) errors.push(`글자 중복: ${k.char}`)
    chars.add(k.char)
    if (!KO.test(k.ko)) errors.push(`${k.id}: 한글 표기 형식 오류 "${k.ko}"`)
    if (!re.test(k.char)) errors.push(`${k.id}: 글자 체계가 맞지 않음 "${k.char}"`)
    addId(k.id, k.char, k.ko, script)
  }
  const counts = { basic: 46, dakuten: 20, handakuten: 5, yoon: 33 }
  for (const [g, n] of Object.entries(counts)) {
    const c = list.filter((k) => k.group === g).length
    if (c !== n) errors.push(`${script} ${g}: ${n}자여야 함 (현재 ${c})`)
  }
}

// 히라가나와 가타카나는 같은 소리 → 같은 한글 표기, 글자는 코드 0x60 차이
for (const h of hiragana) {
  const k = katakana.find((x) => x.id === 'k-' + h.id.slice(2))
  if (!k) errors.push(`${h.id}에 대응하는 가타카나 없음`)
  else {
    if (k.ko !== h.ko || k.romaji !== h.romaji) errors.push(`${h.char}/${k.char} 발음 불일치`)
    const conv = [...h.char].map((c) => String.fromCharCode(c.charCodeAt(0) + 0x60)).join('')
    if (conv !== k.char) errors.push(`${h.char} ↔ ${k.char} 대응 오류`)
  }
}

for (const w of vocab) {
  if (!w.id.startsWith('kw-')) errors.push(`${w.id}: 외래어 id는 kw-로 시작`)
  if (!KATA.test(w.word)) errors.push(`${w.id}: 가타카나 단어가 아님 "${w.word}"`)
  if (!KO.test(w.ko)) errors.push(`${w.id}: 한글 표기 형식 오류 "${w.ko}"`)
  if (!w.meaning.length) errors.push(`${w.id}: 뜻 누락`)
  if (w.word.includes('ー') !== w.ko.includes('-')) errors.push(`${w.id}: 장음 ー ↔ - 표기 불일치 (${w.word} / ${w.ko})`)
  addId(w.id, w.word, w.ko, 'word')
}
// N5 단어
const KANJI_RE = /[\u4e00-\u9fff]/
for (const w of vocabN5) {
  if (!w.id.startsWith('w-')) errors.push(`${w.id}: N5 단어 id는 w-로 시작`)
  if (!HIRA.test(w.kana)) errors.push(`${w.id}: kana는 히라가나여야 함 "${w.kana}"`)
  if (w.word !== w.kana && !KANJI_RE.test(w.word)) errors.push(`${w.id}: word에 한자가 없음 "${w.word}"`)
  if (!w.meaning.length) errors.push(`${w.id}: 뜻 누락`)
  addId(w.id, w.kana, w.ko, 'word')
}
// 모든 단어: 한글 발음이 표기 규칙과 같은지
for (const w of [...vocab, ...vocabN5]) {
  const expect = KO_EXCEPTIONS[w.kana] ?? kana2ko(w.kana)
  if (w.ko !== expect) errors.push(`${w.id}: 한글 발음 "${w.ko}" ≠ 규칙 "${expect}"`)
}

// 한자
const kanjiSet = new Set<string>()
for (const k of kanjiN5) {
  if (kanjiSet.has(k.kanji)) errors.push(`한자 중복: ${k.kanji}`)
  kanjiSet.add(k.kanji)
  if (!/^[가-힣]+ [가-힣]$/.test(k.meaning)) errors.push(`${k.kanji}: 훈음 형식 오류 "${k.meaning}"`)
  for (const r of k.on) {
    if (!KATA.test(r.kana)) errors.push(`${k.kanji}: 음독은 가타카나 "${r.kana}"`)
    if (r.ko !== readingKo(r.kana)) errors.push(`${k.kanji}: ${r.kana} 발음 "${r.ko}" ≠ "${readingKo(r.kana)}"`)
  }
  for (const r of k.kun) {
    if (!/^[\u3040-\u309f()]+$/.test(r.kana)) errors.push(`${k.kanji}: 훈독은 히라가나 "${r.kana}"`)
    if (r.ko !== readingKo(r.kana)) errors.push(`${k.kanji}: ${r.kana} 발음 "${r.ko}" ≠ "${readingKo(r.kana)}"`)
  }
  if (![...k.on, ...k.kun].some((r) => r.kana === k.primary)) errors.push(`${k.kanji}: 대표 읽기가 읽기 목록에 없음`)
  if (!k.examples.length) errors.push(`${k.kanji}: 예시 단어 없음`)
  for (const e of k.examples) {
    const w = vocabN5.find((v) => v.id === e)
    if (!w) errors.push(`${k.kanji}: 없는 예시 ${e}`)
    else if (!w.word.includes(k.kanji)) errors.push(`${k.kanji}: 예시 ${w.word}에 이 한자가 없음`)
  }
  addId(k.id, k.kanji, k.on[0]?.ko ?? '', 'kanji')
}
// ── 문법 ──
/** 문법 토큰의 한글 발음: 조사 は·へ는 [와]·[에], じゃあり는 [자아리]로 끊어 읽음 */
function tokenKo(t: string): string {
  if (t === 'は') return '와'
  if (t === 'へ') return '에'
  const i = t.indexOf('じゃあり')
  if (i >= 0) return kana2ko(t.slice(0, i + 2)) + kana2ko(t.slice(i + 2))
  return kana2ko(t)
}
type GChoice = { t: string; ko: string }
type GItem = {
  id: string; lesson: string; type: string; meaning: string; ko: string
  chunks?: string[][]; chunksKo?: string[][]; blank?: number[]; choices?: GChoice[]; base?: string; baseKo?: string; ask?: string
}
const gItems = grammar.items as GItem[]
const lessons = grammar.lessons as Record<string, { title: string; points: string[]; examples: { chunks: string[][]; ko: string; meaning: string }[] }>
const gMeanings = new Map<string, string>()
for (const g of gItems) {
  addId(g.id, g.id, g.ko, 'grammar')
  if (!g.id.startsWith(`g-${g.lesson}-`)) errors.push(`${g.id}: id는 g-${g.lesson}-로 시작`)
  if (!lessons[g.lesson]) errors.push(`${g.id}: 없는 레슨 ${g.lesson}`)
  if (!g.meaning) errors.push(`${g.id}: 뜻 누락`)
  const mkey = `${g.type}:${g.meaning}`
  if (gMeanings.has(mkey)) errors.push(`${g.id}: 같은 뜻 문제 중복 (${gMeanings.get(mkey)})`)
  gMeanings.set(mkey, g.id)
  if (g.type === 'fill' || g.type === 'order') {
    const { chunks, chunksKo } = g
    if (!chunks || !chunksKo || chunks.length !== chunksKo.length) { errors.push(`${g.id}: chunks/chunksKo 오류`); continue }
    if (g.type === 'order' && chunks.length < 2) errors.push(`${g.id}: 순서 맞추기는 덩어리 2개 이상`)
    chunks.forEach((c, ci) => {
      if (c.length !== chunksKo[ci].length) errors.push(`${g.id}: ${ci}번 덩어리 길이 불일치`)
      c.forEach((t, ti) => {
        if (!/^[\u3040-\u30ff]+$/.test(t)) errors.push(`${g.id}: 가나가 아닌 토큰 "${t}"`)
        if (chunksKo[ci][ti] !== tokenKo(t)) errors.push(`${g.id}: ${t} 발음 "${chunksKo[ci][ti]}" ≠ 규칙 "${tokenKo(t)}"`)
      })
    })
    const ko = chunksKo.map((c) => c.join('')).join(' ')
    if (g.ko !== ko) errors.push(`${g.id}: ko "${g.ko}" ≠ "${ko}"`)
    if (g.type === 'fill') {
      const [ci, ti] = g.blank ?? []
      const ans = chunks[ci]?.[ti]
      if (!g.choices || g.choices.length !== 4) errors.push(`${g.id}: 보기 4개 필요`)
      else {
        if (g.choices[0].t !== ans) errors.push(`${g.id}: 첫 보기(정답) ${g.choices[0].t} ≠ 빈칸 ${ans}`)
        if (new Set(g.choices.map((c) => c.t)).size !== 4) errors.push(`${g.id}: 보기 중복`)
        for (const c of g.choices) if (c.ko !== tokenKo(c.t)) errors.push(`${g.id}: 보기 ${c.t} 발음 "${c.ko}" ≠ "${tokenKo(c.t)}"`)
      }
    }
  } else if (g.type === 'form') {
    if (!g.base || !g.ask || g.baseKo !== tokenKo(g.base ?? '')) errors.push(`${g.id}: base/baseKo/ask 오류 (${g.baseKo} ≠ ${tokenKo(g.base ?? '')})`)
    if (!g.choices || g.choices.length !== 4) errors.push(`${g.id}: 보기 4개 필요`)
    else {
      if (new Set(g.choices.map((c) => c.t)).size !== 4) errors.push(`${g.id}: 보기 중복`)
      for (const c of g.choices) if (c.ko !== tokenKo(c.t)) errors.push(`${g.id}: 보기 ${c.t} 발음 "${c.ko}" ≠ "${tokenKo(c.t)}"`)
      if (g.ko !== g.choices[0].ko) errors.push(`${g.id}: ko가 정답 발음과 다름`)
    }
  } else errors.push(`${g.id}: 알 수 없는 type ${g.type}`)
}
for (const [key, l] of Object.entries(lessons)) {
  if (!l.title || !l.points.length || !l.examples.length) errors.push(`레슨 ${key}: 제목·설명·예문 필요`)
  for (const ex of l.examples) {
    const ko = ex.chunks.map((c) => c.map(tokenKo).join('')).join(' ')
    if (ex.ko !== ko) errors.push(`레슨 ${key} 예문 발음 "${ex.ko}" ≠ "${ko}"`)
  }
}

// ── 상점 ──
const shopIds = new Set<string>()
for (const it of shop) {
  if (shopIds.has(it.id)) errors.push(`상점 id 중복: ${it.id}`)
  shopIds.add(it.id)
  if (!['hat', 'outfit', 'hand'].includes(it.slot) || !it.id.startsWith(it.slot + '-')) errors.push(`상점 ${it.id}: slot 오류`)
  if (it.price < 0 || it.level < 1) errors.push(`상점 ${it.id}: 가격·레벨 오류`)
}
for (const slot of ['hat', 'outfit', 'hand']) if (shop.filter((i) => i.slot === slot && i.price === 0).length !== 1) errors.push(`상점 ${slot}: 기본(0코인) 아이템은 1개여야 함`)

const kmeans = new Set<string>()
for (const k of kanjiN5) {
  if (kmeans.has(k.meaning)) errors.push(`훈음 중복: ${k.meaning}`)
  kmeans.add(k.meaning)
}

const meanings = new Map<string, string>()
for (const w of [...vocab, ...vocabN5]) {
  const m = w.meaning.join(', ')
  if (meanings.has(m)) errors.push(`뜻 중복: ${m} (${meanings.get(m)}, ${w.word})`)
  meanings.set(m, w.word)
}

// 같은 한글 표기 (보기에서 자동 제외 + 로마자 힌트 — 알림만)
for (const script of ['hira']) {
  const byKo = new Map<string, string[]>()
  for (const [, v] of ids) if (v.script === script) byKo.set(v.ko, [...(byKo.get(v.ko) ?? []), v.jp])
  for (const [ko, cs] of byKo) if (cs.length > 1) warn.push(`같은 발음 [${ko}]: ${cs.join(', ')} → 서로 오답 보기로 쓰지 않음 (가타카나도 같음)`)
}

const allChars = new Set([...ids.values()].filter((v) => v.script !== 'word').map((v) => v.jp))
for (const g of confusables.shape) for (const c of g) if (!allChars.has(c)) errors.push(`confusables.shape: 없는 글자 ${c}`)
for (const g of confusables.sound) for (const id of g) if (!ids.has(id)) errors.push(`confusables.sound: 없는 id ${id}`)

const stageIds = new Set<string>()
for (const w of worlds) {
  const seen: string[] = []
  w.stages.forEach((s, i) => {
    if (stageIds.has(s.id)) errors.push(`스테이지 id 중복: ${s.id}`)
    stageIds.add(s.id)
    for (const id of s.items) {
      if (!ids.has(id)) errors.push(`${s.id}: 없는 항목 ${id}`)
      if (seen.includes(id)) warn.push(`${s.id}: ${id}가 이전 스테이지에도 있음`)
      seen.push(id)
    }
    if (s.kind !== 'match' && (!s.monster || !s.monsterName)) errors.push(`${s.id}: 몬스터 누락`)
    if (s.kind !== 'match' && s.items.length === 0 && !s.review) errors.push(`${s.id}: 출제 항목이 없음`)
    if (s.kind === 'match' && i === 0) errors.push(`${s.id}: 짝맞추기는 배틀 뒤에 와야 함`)
    for (const script of new Set(seen.map((id) => ids.get(id)!.script))) {
      const ko = new Set(seen.filter((id) => ids.get(id)!.script === script).map((id) => (script === 'hira' || script === 'kata' ? ids.get(id)!.ko : id)))
      if (ko.size < 4) errors.push(`${s.id}: ${script} 보기를 만들 발음이 4개 미만`)
      if (s.kind === 'match' && ko.size < s.count) errors.push(`${s.id}: 짝 ${s.count}개를 만들 항목 부족`)
    }
    if (s.count < 1) errors.push(`${s.id}: count 오류`)
    if (i === w.stages.length - 1 && s.kind !== 'boss') warn.push(`${w.id}: 마지막 스테이지가 보스가 아님`)
  })
  if (w.available) {
    const src = w.id === 'w1' ? hiragana : w.id === 'w2' ? katakana : []
    const missing = src.filter((k) => !seen.includes(k.id)).map((k) => k.char)
    if (missing.length) errors.push(`${w.id}에서 다루지 않은 글자: ${missing.join(' ')}`)
    if (w.id === 'w3') {
      const mw = vocabN5.filter((v) => !seen.includes(v.id)).map((v) => v.kana)
      if (mw.length) errors.push(`w3에서 다루지 않은 단어: ${mw.join(' ')}`)
    }
    if (w.id === 'w4') {
      const mk = kanjiN5.filter((k) => !seen.includes(k.id)).map((k) => k.kanji)
      if (mk.length) errors.push(`w4에서 다루지 않은 한자: ${mk.join(' ')}`)
    }
    if (w.id === 'w5') {
      const mg = gItems.filter((g) => !seen.includes(g.id)).map((g) => g.id)
      if (mg.length) errors.push(`w5에서 다루지 않은 문법 문제: ${mg.join(' ')}`)
      for (const st of w.stages as { id: string; lesson?: string }[]) if (st.lesson && !lessons[st.lesson]) errors.push(`${st.id}: 없는 레슨 ${st.lesson}`)
    }
    if (w.id === 'w2') {
      const mw = vocab.filter((v) => !seen.includes(v.id)).map((v) => v.word)
      if (mw.length) errors.push(`w2에서 다루지 않은 외래어: ${mw.join(' ')}`)
    }
  }
}

warn.forEach((m) => console.log('⚠️ ', m))
if (errors.length) {
  errors.forEach((m) => console.error('❌', m))
  process.exit(1)
}
console.log(`✅ 데이터 검수 통과: 히라가나 ${hiragana.length}자, 가타카나 ${katakana.length}자, 외래어 ${vocab.length}개, N5 단어 ${vocabN5.length}개, 한자 ${kanjiN5.length}자, 문법 ${gItems.length}문제, 상점 ${shop.length}개, 스테이지 ${stageIds.size}개`)
