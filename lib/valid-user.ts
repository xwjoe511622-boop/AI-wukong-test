/**
 * 有效用户与部族奖励的结算周期：每天北京时间 18:00 结算一次，一个周期 24 小时（前一天 18:00 到当天 18:00）。
 * 18:00 整点发生的事归下一个周期。
 *
 * 有效用户（自己和伞下成员同一套规则）：本周期内满足任意一条——
 * 1. 召唤过一次悟空，不管召唤成功还是失败；
 * 2. 洞府里持有至少 1 只悟空（修炼中、等待传承都算，已传承走的不算）。
 */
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
type ContractLike = { finishedAt?: number }

/**
 * 自己现在是不是有效用户：看最近一轮召唤的结果，每一轮都会更新。
 * - 确认召唤：有效（没匹配上也算；匹配成功后在打款时限内、或已按时打款，都算）；
 * - 参与了但没点「确认召唤」：无效；
 * - 匹配成功后逾期未打款：无效，洞府里有悟空也不算；
 * - 还在 10 分钟确认时间里、没点确认的那一轮先不算，按上一轮判定；
 * - 从没参与过召唤：洞府里养着悟空算有效，否则无效。
 * 一直不参与、多久之后变回无效，由后端设定。
 */
export function isValidUser(entries: EntryLike[], contracts: ContractLike[], now: number) {
  const decided = entries
    .filter(e => e.enteredAt <= now && !(e.status === 'waiting' && !e.summonedAt))
    .sort((a, b) => a.enteredAt - b.enteredAt)
  const last = decided[decided.length - 1]
  if (!last) return contracts.some(c => !c.finishedAt)
  return last.status !== 'missed' && last.status !== 'forfeited'
}

export const VALID_RULE_SHORT = '看你最近一轮召唤：确认召唤（没匹配上也算）、匹配成功后按时打款，是有效用户；参与后没点「确认召唤」，或匹配成功后逾期未打款，是无效用户。'
export const VALID_RULE_CYCLE = '每一轮召唤都会更新：下一轮确认召唤，就恢复为有效。只养悟空、没有再参与召唤也算有效；逾期未打款时，洞府里有悟空也不算。团队奖励每天 18:00 统一结算：那一刻是有效用户才发进「待领取」，不是有效用户则当天的奖励不发放。'
