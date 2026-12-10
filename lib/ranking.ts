import { PREVIEW_ONLY, TRIAL_MODE } from './game-data'
import { netProfit } from './cultivation-preview'
import { beijingDate } from './summon-preview'
import { demoAddress, uidOf } from './wallet'
import type { ProductState } from './product-state'

/**
 * 盈利排行榜：按一段时间内传承结算拿到的修炼增长排名，取前 100 名。
 * 体验版每天一榜；正式版每周一榜（周一 00:00 到周日 24:00，北京时间），前 100 名发蟠桃奖励。
 * 榜单是全站数据，只能由后端给（state.ranking）；预览页没有后端，放一份示例数据看样子。
 */
export const RANKING_SIZE = 100
/** avatar：用户自己设置的头像（后端给的图片地址或 data URL）；没有就显示默认头像 */
export type RankingRow = { rank: number; uid: string; address: string; profitCents: number; avatar?: string; /** 用户名；没有则显示默认名 */ nickname?: string }
/** trial：体验版的每日榜，比的是体验资产 */
export type Ranking = { weekly: boolean; trial: boolean; from: number; to: number; rows: RankingRow[]; mine: { rank: number | null; profitCents: number }; demo: boolean }

const DAY = 86_400_000, BEIJING = 8 * 3_600_000
/** 这一期榜单的起止（北京时间）：体验版是今天，正式版是本周一到下周一 */
export function rankingPeriod(now: number, weekly = !TRIAL_MODE) {
  const dayStart = Math.floor((now + BEIJING) / DAY) * DAY - BEIJING
  if (!weekly) return { from: dayStart, to: dayStart + DAY }
  // 1970-01-01 是周四：往回退到周一
  const weekday = (Math.floor((now + BEIJING) / DAY) + 3) % 7
  return { from: dayStart - weekday * DAY, to: dayStart + (7 - weekday) * DAY }
}
/** 我这一期的盈利：这段时间里完成传承的悟空实际到手的修炼盈利之和（扣掉 AI Agent 服务费） */
export function myProfit(state: Pick<ProductState, 'history'> | null | undefined, from: number, to: number) {
  return (state?.history ?? []).filter(h => h.claimedAt >= from && h.claimedAt < to).reduce((sum, h) => sum + netProfit(h), 0)
}
/** 示例头像：七个阶段的悟空，夹着几个没设置头像的 */
const DEMO_AVATARS = ['great_sage', 'destiny_sage', 'infinite_sage', 'battle_wukong', 'wukong', '', 'spirit_monkey', 'stone_spirit', '']
function demoRows(seed: string): RankingRow[] {
  let top = 2_400_000
  return Array.from({ length: RANKING_SIZE }, (_, i) => {
    const address = demoAddress(`rank-${seed}-${i}`)
    top = Math.max(1_000, Math.round(top * (0.93 + (parseInt(address.slice(2, 6), 16) % 50) / 1000)))
    const face = i < 3 ? DEMO_AVATARS[i] : DEMO_AVATARS[parseInt(address.slice(6, 10), 16) % DEMO_AVATARS.length]
    return { rank: i + 1, uid: uidOf(address), address, profitCents: top, ...(face ? { avatar: `/assets/avatars/${face}.webp` } : {}) }
  })
}
export function ranking(state: (Pick<ProductState, 'history' | 'playerId'> & { ranking?: RankingRow[] }) | null | undefined, now: number, weekly = !TRIAL_MODE): Ranking {
  const { from, to } = rankingPeriod(now, weekly)
  const given = state?.ranking
  const rows = (given?.length ? given : PREVIEW_ONLY ? demoRows(beijingDate(from)) : []).slice(0, RANKING_SIZE)
  const profitCents = myProfit(state, from, to)
  const listed = state ? rows.find(r => r.address.toLowerCase() === state.playerId.toLowerCase()) : undefined
  return { weekly, trial: TRIAL_MODE && !weekly, from, to, rows, mine: { rank: listed?.rank ?? null, profitCents: listed?.profitCents ?? profitCents }, demo: !given?.length && rows.length > 0 }
}
