/**
 * 가나 → 한글 발음 (이 앱의 표기 규칙). 데이터 검수에 사용.
 * - 장음: おう·おお·うう·えい·ええ·いい·ああ, ー → '-'
 * - っ → 앞 글자 받침 ㅅ / ん → 앞 글자 받침 ㄴ (맨 앞이면 '응')
 */
import hiragana from '../src/data/hiragana.json' with { type: 'json' }

const KO = new Map(hiragana.map((k) => [k.char, k.ko]))
const VOWEL = new Map(hiragana.map((k) => [k.char, k.romaji.at(-1)!]))
const SMALL = new Set(['ゃ', 'ゅ', 'ょ'])
const LONG = new Set(['o う', 'u う', 'o お', 'e い', 'e え', 'i い', 'a あ'])

const toHira = (s: string) => [...s].map((c) => (c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 0x60) : c)).join('')
const addJong = (syl: string, idx: number) => String.fromCharCode(syl.charCodeAt(0) + idx)

export function kana2ko(word: string): string {
  const s = [...toHira(word)]
  const parts: string[] = []
  let vowel: string | null = null
  for (let i = 0; i < s.length; i++) {
    let t = s[i]
    if (SMALL.has(s[i + 1])) t += s[++i]
    const last = parts.length - 1
    if (t === 'っ' || t === 'ん') {
      if (last >= 0 && parts[last] !== '-') parts[last] = addJong(parts[last], t === 'っ' ? 19 : 4)
      else parts.push('응')
      vowel = null
    } else if (t === 'ー') parts.push('-')
    else if (vowel && LONG.has(`${vowel} ${t}`)) {
      parts.push('-')
      vowel = null
    } else {
      const ko = KO.get(t)
      if (!ko) throw new Error(`${word}: 변환할 수 없는 글자 ${t}`)
      parts.push(ko)
      vowel = VOWEL.get(t)!
    }
  }
  return parts.join('')
}

/** た(べる) → 타(베루) */
export function readingKo(r: string): string {
  const m = r.match(/^(.*?)\((.*)\)$/)
  return m ? `${kana2ko(m[1])}(${kana2ko(m[2])})` : kana2ko(r)
}
