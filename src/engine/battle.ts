export const PLAYER_MAX_HP = 5
export const BASE_DAMAGE = 10

/** 연속 정답 수(이번 정답 포함)에 따른 배율 */
export function comboMultiplier(combo: number): number {
  if (combo >= 5) return 2
  if (combo >= 3) return 1.5
  return 1
}

export function damageFor(combo: number): number {
  return Math.round(BASE_DAMAGE * comboMultiplier(combo))
}

/** 실수 없이 count문제를 맞혔을 때 딱 쓰러지도록 HP 설정 */
export function monsterMaxHp(count: number): number {
  let hp = 0
  for (let c = 1; c <= count; c++) hp += damageFor(c)
  return hp
}

export function starsFor(hpLeft: number): 0 | 1 | 2 | 3 {
  if (hpLeft >= 5) return 3
  if (hpLeft >= 3) return 2
  if (hpLeft >= 1) return 1
  return 0
}

export function rewardsFor(correct: number, stars: number, isBoss: boolean, firstClear: boolean) {
  const exp = correct * 5 + (stars > 0 ? 20 : 0) + (isBoss ? 50 : 0) + (firstClear ? 20 : 0)
  const coins = stars * 5 + (isBoss && stars > 0 ? 30 : 0)
  return { exp, coins }
}

/** 레벨 L → L+1에 필요한 경험치 */
export function expToNext(level: number): number {
  return 80 + level * 40
}
