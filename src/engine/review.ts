import { itemsById } from '../data'
import type { Item } from '../types/content'
import type { SrsCard } from './srs'
import { MASTERED_BOX } from './srs'
import type { WrongEntry } from '../store/useSave'

/** 지금 복습할 때가 된 항목 (오래 기다린 것부터) */
export function dueItems(srs: Record<string, SrsCard>, now = Date.now()): Item[] {
  return Object.entries(srs)
    .filter(([id, c]) => c.due <= now && itemsById.has(id))
    .sort((a, b) => a[1].box - b[1].box || a[1].due - b[1].due)
    .map(([id]) => itemsById.get(id)!)
}

/** 다음 복습 시각 (없으면 null) */
export function nextDue(srs: Record<string, SrsCard>, now = Date.now()): number | null {
  const future = Object.values(srs)
    .map((c) => c.due)
    .filter((d) => d > now)
  return future.length ? Math.min(...future) : null
}

/** 오답노트 중 아직 못 외운 항목 (많이 틀린 순) */
export function weakItems(wrong: Record<string, WrongEntry>, srs: Record<string, SrsCard>): Item[] {
  return Object.entries(wrong)
    .filter(([id]) => itemsById.has(id) && (srs[id]?.box ?? 0) < MASTERED_BOX)
    .sort((a, b) => b[1].count - a[1].count || b[1].lastAt - a[1].lastAt)
    .map(([id]) => itemsById.get(id)!)
}

export function formatWhen(ts: number, now = Date.now()): string {
  const diff = ts - now
  if (diff <= 0) return '지금'
  const min = Math.round(diff / 60_000)
  if (min < 60) return `${min}분 뒤`
  const h = Math.round(min / 60)
  if (h < 24) return `${h}시간 뒤`
  return `${Math.round(h / 24)}일 뒤`
}
