import { findStage, getItem, itemsById, knownItemsUpTo } from '../data'
import type { Item, MonsterKind, QuestionType } from '../types/content'
import { shuffle } from './random'

export type Theme = 'village' | 'forest' | 'market' | 'temple' | 'castle' | 'boss' | 'review'

/** 배틀 한 판의 설정 (스테이지든 복습이든 같은 형식) */
export interface BattleSetup {
  id: string
  mode: 'stage' | 'review'
  title: string
  focus: Item[]
  reviewPool: Item[]
  /** 오답 보기를 고를 '이미 배운' 항목 */
  known: Item[]
  types: QuestionType[]
  count: number
  monster: MonsterKind
  monsterName: string
  isBoss: boolean
  timerScale: number
  theme: Theme
  nextStageId?: string
  /** 문법 설명 (grammar.json lessons) */
  lesson?: string
}

const THEME: Record<string, Theme> = { w1: 'village', w2: 'forest', w3: 'market', w4: 'temple', w5: 'castle' }

export function stageSetup(stageId: string): BattleSetup {
  const { world, stage, index } = findStage(stageId)!
  const known = knownItemsUpTo(world, index)
  const isBoss = stage.kind === 'boss'
  return {
    id: stage.id,
    mode: 'stage',
    title: stage.name,
    focus: stage.items.map(getItem),
    reviewPool: stage.review ? known : [],
    known,
    types: stage.questionTypes,
    count: stage.count,
    monster: stage.monster ?? 'slime',
    monsterName: stage.monsterName ?? '몬스터',
    isBoss,
    timerScale: stage.timerScale ?? 1,
    theme: isBoss ? 'boss' : (THEME[world.id] ?? 'village'),
    nextStageId: world.stages[index + 1]?.id,
    lesson: stage.lesson,
  }
}

/** 복습 배틀: 주어진 항목을 한 번씩 (최대 15개) */
export function reviewSetup(items: Item[], title: string, seenIds: string[]): BattleSetup {
  const focus = shuffle(items).slice(0, 15)
  return {
    id: 'review',
    mode: 'review',
    title,
    focus,
    reviewPool: [],
    known: seenIds.map((id) => itemsById.get(id)).filter((i): i is Item => !!i),
    types: [],
    count: focus.length,
    monster: 'ghost',
    monsterName: '망각 유령',
    isBoss: false,
    timerScale: 1,
    theme: 'review',
  }
}
