export interface SrsCard {
  /** 0~5. 높을수록 오래 기억하고 있는 항목 */
  box: number
  /** 다음 복습 시각 (ms) */
  due: number
  correct: number
  wrong: number
}

const MIN = 60_000
const DAY = 24 * 60 * MIN
/** box별 다음 복습 간격: 10분 → 1일 → 3일 → 7일 → 14일 → 30일 */
export const INTERVALS = [10 * MIN, 1 * DAY, 3 * DAY, 7 * DAY, 14 * DAY, 30 * DAY]
export const MAX_BOX = INTERVALS.length - 1
/** box가 이 값 이상이면 '외운 글자' */
export const MASTERED_BOX = 2

export function reviewCard(card: SrsCard | undefined, correct: boolean, now = Date.now()): SrsCard {
  const c: SrsCard = card ? { ...card } : { box: 0, due: now, correct: 0, wrong: 0 }
  if (correct) {
    c.correct++
    // 복습 시기가 됐을 때 맞혀야 상자가 올라감 (한 판에서 여러 번 맞혀도 1칸)
    if (now >= c.due) {
      c.box = Math.min(c.box + 1, MAX_BOX)
      c.due = now + INTERVALS[c.box]
    }
  } else {
    c.wrong++
    c.box = 0
    c.due = now + INTERVALS[0]
  }
  return c
}

export function isDue(card: SrsCard, now = Date.now()): boolean {
  return now >= card.due
}
