/**
 * 有效用户与部族奖励的结算周期：每天北京时间 18:00 结算一次，一个周期 24 小时（前一天 18:00 到当天 18:00）。
 * 18:00 整点发生的事归下一个周期。
 *
 * 有效用户：召唤和修炼都达标（见 invalidReasons）。
 */
import { RULES, pausedSlot, slotAt, trainedDays, type Contract } from './cultivation-preview'

export const SETTLE_HOUR = 18
const CST = 8 * 3600000
const DAY = 86400000

/** now 所在周期的开始时刻（最近一次 18:00，含整点） */
export function cycleStart(now: number) {
  const local = now + CST
  const dayStart = Math.floor(local / DAY) * DAY
  const settle = dayStart + SETTLE_HOUR * 3600000
  return (local >= settle ? settle : settle - DAY) - CST
}
/** 下一次 18:00 结算的时刻 */
export const nextSettle = (now: number) => cycleStart(now) + DAY

type EntryLike = { enteredAt: number; summonedAt?: number; status?: 'waiting' | 'success' | 'refunded' | 'forfeited' | 'missed' }
type ContractLike = Partial<Contract> & { finishedAt?: number }
type TradeLike = { role: string; status: string; paidAt?: number; overdueAt?: number }

/** 无效的原因：没修炼、最近一轮没确认召唤、有逾期还没靠付款恢复、本周期还没参与召唤 */
export type InvalidReason = 'untrained' | 'missed' | 'overdue' | 'none'

/**
 * 这只悟空有没有「漏修还没补上」：某个修炼时段结束了却没修（违约暂停的时段不算），之后也没再修过，就算未修炼。
 * 已修满、已传承走的不算。返回最近一次漏修的时段（从 0 起），没有就是 null。
 */
export function untrainedSlot(c: ContractLike, now: number): number | null {
  if (c.finishedAt || !c.stage || !RULES[c.stage] || !Number.isFinite(c.started)) return null
  const need = RULES[c.stage].days, done = new Set(trainedDays(c as Contract)), cur = slotAt(c as Contract, now)
  let count = 0, last = -1
  for (let i = 0; i < cur && count < need; i++) {
    if (done.has(i)) count++
    else if (!pausedSlot(c as Contract, i)) last = i
  }
  if (last < 0 || count >= need) return null
  return [...done].some(i => i > last) ? null : last
}

/**
 * 现在为什么不是有效用户（空数组 = 有效）。要同时满足：
 * - 修炼：洞府里没有漏修还没补上的悟空（修炼一次就恢复）；
 * - 召唤：最近一轮确认召唤（没匹配上也算）或按时打款；没确认的，下一轮确认召唤就恢复；
 * - 逾期：匹配成功后逾期未打款，必须之后再成功打款一笔才恢复，只确认召唤不算；
 * - 从没参与过召唤：洞府里养着悟空算达标，否则是「还没参与召唤」。
 * 还在 10 分钟确认时间里、没点确认的那一轮先不算，按上一轮判定。
 */
export function invalidReasons(entries: EntryLike[], contracts: ContractLike[], now: number, trades?: TradeLike[]): InvalidReason[] {
  const reasons: InvalidReason[] = []
  if (contracts.some(c => untrainedSlot(c, now) !== null)) reasons.push('untrained')
  const decided = entries
    .filter(e => e.enteredAt <= now && !(e.status === 'waiting' && !e.summonedAt))
    .sort((a, b) => a.enteredAt - b.enteredAt)
  const last = decided[decided.length - 1]
  if (!last) { if (!contracts.some(c => !c.finishedAt)) reasons.push('none') }
  else if (last.status === 'missed') reasons.push('missed')
  if (trades) {
    const overdueAt = Math.max(-Infinity, ...trades.filter(t => t.role === 'payer' && t.status === 'overdue').map(t => t.overdueAt ?? 0))
    if (Number.isFinite(overdueAt) && !trades.some(t => t.role === 'payer' && (t.paidAt ?? -Infinity) > overdueAt)) reasons.push('overdue')
  } else if (last?.status === 'forfeited') reasons.push('overdue')
  return reasons
}

export function isValidUser(entries: EntryLike[], contracts: ContractLike[], now: number, trades?: TradeLike[]) {
  return invalidReasons(entries, contracts, now, trades).length === 0
}

export const VALID_RULE_SHORT = '召唤和修炼都达标才是有效用户：最近一轮确认召唤（没匹配上也算）或按时付款，并且洞府里该修炼的悟空都修炼了。没点「确认召唤」、逾期未付款、漏修没补上，都会变成无效用户。'
export const VALID_RULE_CYCLE = '恢复方式：没确认召唤的，下一轮确认召唤即恢复；漏修的，修炼一次即恢复；逾期未付款的，必须再成功付款一笔才恢复。团队奖励每天 18:00 统一结算：那一刻是有效用户才进入「待领取」，否则当天奖励按规则失效。'
