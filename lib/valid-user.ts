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

type EntryLike = { enteredAt: number; summonedAt?: number }
type ContractLike = { finishedAt?: number }

/** 自己现在是不是有效用户 */
export function isValidUser(entries: EntryLike[], contracts: ContractLike[], now: number) {
  const from = cycleStart(now)
  const summoned = entries.some(e => (e.summonedAt ?? e.enteredAt) >= from && (e.summonedAt ?? e.enteredAt) <= now)
  const holding = contracts.some(c => !c.finishedAt)
  return summoned || holding
}

export const VALID_RULE_SHORT = '本周期内召唤过一次悟空（成功或失败都算），或洞府里持有至少 1 只悟空，即为有效用户。'
export const VALID_RULE_CYCLE = '每天 18:00 结算一次，周期为前一天 18:00 至当天 18:00；18:00 当时的召唤计入下一周期。修炼中、等待传承的悟空都算持有。'
