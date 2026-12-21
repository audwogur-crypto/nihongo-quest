import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { QuestionType } from '../types/content'
import { reviewCard, type SrsCard } from '../engine/srs'
import { daysBetween, localDate } from '../engine/date'
import { expToNext } from '../engine/battle'
import { DEFAULT_GEAR, shopItems } from '../data'

export interface StageRecord {
  cleared: boolean
  stars: 0 | 1 | 2 | 3
  bestCombo: number
}

export interface WrongEntry {
  count: number
  lastAt: number
  lastType: QuestionType
}

export interface Settings {
  rate: 'normal' | 'slow'
  autoPlay: boolean
  sfx: boolean
  /** 0이면 제한 시간 없음 */
  timerSec: number
  /** 자유 모드: 모든 월드·스테이지 열기 */
  freeMode: boolean
}

export interface SaveData {
  version: 1
  player: { level: number; exp: number; coins: number; owned: string[]; equipped: Record<string, string> }
  stages: Record<string, StageRecord>
  srs: Record<string, SrsCard>
  wrongNote: Record<string, WrongEntry>
  streak: { current: number; best: number; lastDate: string }
  stats: { answered: number; correct: number }
  settings: Settings
}

interface Actions {
  recordAnswer: (itemId: string, type: QuestionType, correct: boolean) => void
  finishStage: (stageId: string, stars: 0 | 1 | 2 | 3, bestCombo: number) => void
  addRewards: (exp: number, coins: number) => { leveledUp: boolean }
  touchStreak: () => void
  updateSettings: (patch: Partial<Settings>) => void
  removeWrong: (ids: string[]) => void
  buyItem: (id: string) => boolean
  equip: (id: string) => void
  resetAll: () => void
}

export const initialSave = (): SaveData => ({
  version: 1,
  player: { level: 1, exp: 0, coins: 0, owned: [...DEFAULT_GEAR], equipped: { hat: 'hat-band-red', outfit: 'outfit-blue', hand: 'hand-none' } },
  stages: {},
  srs: {},
  wrongNote: {},
  streak: { current: 0, best: 0, lastDate: '' },
  stats: { answered: 0, correct: 0 },
  settings: { rate: 'normal', autoPlay: true, sfx: true, timerSec: 10, freeMode: false },
})

export const useSave = create<SaveData & Actions>()(
  persist(
    (set, get) => ({
      ...initialSave(),

      recordAnswer: (itemId, type, correct) =>
        set((s) => {
          const wrongNote = { ...s.wrongNote }
          if (!correct) {
            const prev = wrongNote[itemId]
            wrongNote[itemId] = { count: (prev?.count ?? 0) + 1, lastAt: Date.now(), lastType: type }
          }
          return {
            srs: { ...s.srs, [itemId]: reviewCard(s.srs[itemId], correct) },
            wrongNote,
            stats: { answered: s.stats.answered + 1, correct: s.stats.correct + (correct ? 1 : 0) },
          }
        }),

      finishStage: (stageId, stars, bestCombo) =>
        set((s) => {
          const prev = s.stages[stageId]
          const rec: StageRecord = {
            cleared: (prev?.cleared ?? false) || stars > 0,
            stars: Math.max(prev?.stars ?? 0, stars) as 0 | 1 | 2 | 3,
            bestCombo: Math.max(prev?.bestCombo ?? 0, bestCombo),
          }
          return { stages: { ...s.stages, [stageId]: rec } }
        }),

      addRewards: (exp, coins) => {
        const p = { ...get().player }
        p.exp += exp
        p.coins += coins
        let leveledUp = false
        while (p.exp >= expToNext(p.level)) {
          p.exp -= expToNext(p.level)
          p.level++
          leveledUp = true
        }
        set({ player: p })
        return { leveledUp }
      },

      touchStreak: () =>
        set((s) => {
          const today = localDate()
          if (s.streak.lastDate === today) return {}
          const gap = s.streak.lastDate ? daysBetween(s.streak.lastDate, today) : 99
          const current = gap === 1 ? s.streak.current + 1 : 1
          return { streak: { current, best: Math.max(s.streak.best, current), lastDate: today } }
        }),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      removeWrong: (ids) =>
        set((s) => {
          const wrongNote = { ...s.wrongNote }
          ids.forEach((id) => delete wrongNote[id])
          return { wrongNote }
        }),

      buyItem: (id) => {
        const item = shopItems.find((i) => i.id === id)
        const p = get().player
        if (!item || p.owned.includes(id) || p.coins < item.price || p.level < item.level) return false
        set({ player: { ...p, coins: p.coins - item.price, owned: [...p.owned, id], equipped: { ...p.equipped, [item.slot]: id } } })
        return true
      },

      equip: (id) => {
        const item = shopItems.find((i) => i.id === id)
        const p = get().player
        if (!item || !p.owned.includes(id)) return
        set({ player: { ...p, equipped: { ...p.equipped, [item.slot]: id } } })
      },

      resetAll: () => set({ ...initialSave(), streak: { current: 1, best: 1, lastDate: localDate() } }),
    }),
    {
      name: 'nq-save-v1',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // 앞으로 저장 형식이 바뀌면 여기서 이전 데이터를 변환
      migrate: (persisted) => ({ ...initialSave(), ...(persisted as Partial<SaveData>) }) as SaveData & Actions,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SaveData>
        return {
          ...current,
          ...p,
          settings: { ...current.settings, ...(p.settings ?? {}) },
          player: {
            ...current.player,
            ...(p.player ?? {}),
            owned: [...new Set([...DEFAULT_GEAR, ...(p.player?.owned ?? [])])],
            equipped: { ...current.player.equipped, ...(p.player?.equipped ?? {}) },
          },
        }
      },
    },
  ),
)
