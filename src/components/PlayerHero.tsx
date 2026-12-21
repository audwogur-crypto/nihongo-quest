import { useSave } from '../store/useSave'
import { Hero } from './Characters'

/** 저장된 꾸미기 아이템을 입은 플레이어 */
export function PlayerHero({ size, className }: { size?: number; className?: string }) {
  const equipped = useSave((s) => s.player.equipped)
  return <Hero size={size} className={className} look={equipped} />
}
