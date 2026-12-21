export type KanaGroup = 'basic' | 'dakuten' | 'handakuten' | 'yoon'
export type Script = 'hira' | 'kata' | 'word' | 'kanji' | 'grammar'

/** hiragana.json / katakana.json 한 항목 */
export interface Kana {
  id: string
  char: string
  romaji: string
  /** 한글 발음 표기 */
  ko: string
  row: string
  group: KanaGroup
}

/** vocab_*.json 한 항목 */
export interface VocabWord {
  id: string
  word: string
  kana: string
  ko: string
  meaning: string[]
  topic: string
  pos?: string
}

export interface KanjiReading {
  /** 음독은 가타카나, 훈독은 히라가나 (送り仮名는 괄호: た(べる)) */
  kana: string
  ko: string
}

/** kanji_n5.json 한 항목 */
export interface KanjiEntry {
  id: string
  kanji: string
  /** 훈음 (예: 물 수) */
  meaning: string
  on: KanjiReading[]
  kun: KanjiReading[]
  /** 문제에 쓰는 대표 읽기 */
  primary: string
  group: string
  /** 예시 단어 id (vocab_n5.json) */
  examples: string[]
}

/** 앱 내부에서 쓰는 공통 학습 항목 (글자·단어 모두) */
export interface Item {
  id: string
  script: Script
  /** 화면에 보여줄 일본어 */
  jp: string
  /** 한글 발음 */
  ko: string
  romaji?: string
  /** 단어의 뜻 */
  meaning?: string
  group?: KanaGroup
  row?: string
  /** 단어: 한자 표기 (가나와 다를 때) / 주제 */
  kanji?: string
  topic?: string
  /** 한자: 대표 읽기, 모든 읽기(히라가나·괄호 제거), 음·훈, 예시 단어 */
  reading?: string
  alt?: string[]
  on?: KanjiReading[]
  kun?: KanjiReading[]
  examples?: string[]
  /** 문법 문제 원본 */
  grammar?: GrammarEntry
}

export interface Confusables {
  /** 모양이 비슷한 글자 묶음 (글자로 표기) */
  shape: string[][]
  /** 발음이 비슷한 항목 묶음 (id로 표기) */
  sound: string[][]
}

export type KanaQuestionType = 'char2sound' | 'sound2char' | 'listen2char'
export type WordQuestionType = 'word2meaning' | 'meaning2word' | 'listen2word' | 'listen2meaning'
export type KanjiQuestionType = 'kanji2meaning' | 'meaning2kanji' | 'kanji2reading' | 'listen2kanji'
export type GrammarQuestionType = 'gfill' | 'gorder' | 'gform' | 'listen2sentence'
export type QuestionType = KanaQuestionType | WordQuestionType | KanjiQuestionType | GrammarQuestionType

/** grammar.json */
export interface GrammarChoice {
  t: string
  ko: string
}
export interface GrammarEntry {
  id: string
  lesson: string
  type: 'fill' | 'order' | 'form'
  note: string
  meaning: string
  ko: string
  /** fill·order: 문장 덩어리(문절)별 토큰 */
  chunks?: string[][]
  chunksKo?: string[][]
  /** fill: 빈칸 위치 [덩어리, 토큰] */
  blank?: [number, number]
  /** fill·form: 첫 번째가 정답 */
  choices?: GrammarChoice[]
  /** form: 기본형과 요청 */
  base?: string
  baseKo?: string
  ask?: string
}
export interface GrammarLesson {
  title: string
  points: string[]
  examples: { chunks: string[][]; ko: string; meaning: string }[]
}

export type MonsterKind = 'slime' | 'mushroom' | 'bat' | 'ghost' | 'tanuki' | 'oni' | 'kappa' | 'kitsune' | 'robot' | 'tengu'

export interface Stage {
  id: string
  name: string
  kind: 'battle' | 'boss' | 'match'
  /** 이 스테이지에서 새로 배우는 항목 id */
  items: string[]
  /** true면 같은 월드의 이전 스테이지 항목도 섞어서 출제 */
  review?: boolean
  questionTypes: QuestionType[]
  /** 배틀: 실수 없이 풀 때 문제 수 (몬스터 HP 기준) / 짝맞추기: 짝 수 */
  count: number
  monster?: MonsterKind
  monsterName?: string
  /** 제한 시간 배율 (보스는 0.8 → 더 짧음) */
  timerScale?: number
  /** 문법 스테이지: 배우기 화면에 보여줄 설명 */
  lesson?: string
}

export interface World {
  id: string
  name: string
  emoji: string
  available: boolean
  stages: Stage[]
}

export type ShopSlot = 'hat' | 'outfit' | 'hand'
export interface ShopItem {
  id: string
  slot: ShopSlot
  name: string
  price: number
  /** 이 레벨부터 구매 가능 */
  level: number
}
