/**
 * 到账动画的「接力棒」：领取奖励或确认收款的动画播完后，跳到「我的」页，
 * 由「我的乾坤袋」卡片接住：硬币飞进 USDT 余额，余额从到账前跳着涨到到账后。
 * 只在这一次跳转里有效，用过就清掉。
 */
export type PendingIncome = { cents: number; before: number; at: number }
let pending: PendingIncome | null = null
export function queueIncome(p: Omit<PendingIncome, 'at'>) { pending = { ...p, at: Date.now() } }
/** 取出并清掉；超过 10 秒的不算（比如用户中途去了别的页面） */
export function takeIncome(): PendingIncome | null {
  const p = pending; pending = null
  return p && Date.now() - p.at < 10_000 ? p : null
}
