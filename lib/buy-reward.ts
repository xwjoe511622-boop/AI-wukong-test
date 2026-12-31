/**
 * 部族购桃奖励：部族成员购买蟠桃时，沿推荐关系往上按差额发放（购买人自己不拿）。
 * - 比例看每个上级自己「整个部族的有效用户人数」（18:00 结算时）：不足 10 人没有资格；两档之间按低的那档。
 * - 差额：从购买人的邀请人开始往上，每人拿「自己的比例 − 下面已发过的最高比例」；相同或更低的拿 0。
 * - 单笔订单累计最多 50%；没分完的部分不发（归平台）。
 * - 每天 18:00 统一结算：只在那一刻是有效用户的人之间算差额。
 *   不是有效用户的人这笔失效，也不占比例：上面的有效用户按「自己的比例 − 下面有效用户中最高的比例」拿。
 * - 比例（档位）也按 18:00 那一刻的部族有效人数；领取不收费。
 */

/** [整个部族有效人数门槛, 比例 %]，从低到高 */
export const BUY_REWARD_TIERS: readonly (readonly [number, number])[] = [
  [10, 5], [50, 10], [100, 15], [200, 20], [300, 25], [500, 30], [750, 35], [1_000, 40], [1_500, 45], [2_000, 50],
]
/** 单笔订单累计比例上限（%） */
export const BUY_REWARD_CAP = 50

/** 按整个部族的有效人数给出比例（%）；不足 10 人为 0 */
export function buyRewardRate(validTeam: number): number {
  let rate = 0
  for (const [need, pct] of BUY_REWARD_TIERS) if (validTeam >= need) rate = pct
  return rate
}

/** 下一档：还差多少人、到了是多少比例；已是最高档返回 null */
export function nextBuyTier(validTeam: number): { need: number; rate: number } | null {
  const next = BUY_REWARD_TIERS.find(([need]) => validTeam < need)
  return next ? { need: next[0] - validTeam, rate: next[1] } : null
}

/**
 * 差额拆分：chain = 从购买人的邀请人开始往上，每一级的比例（%）。
 * 返回每一级实际拿到的差额比例（%），和 chain 一一对应。
 */
export function buyRewardSplit(chain: readonly number[]): number[] {
  let paid = 0
  return chain.map(rate => {
    const capped = Math.min(Math.max(rate, 0), BUY_REWARD_CAP)
    const diff = capped > paid ? capped - paid : 0
    paid = Math.max(paid, capped)
    return diff
  })
}

/**
 * 18:00 结算时的差额拆分：valid[i] = 第 i 级那一刻是否有效用户。
 * 无效的人返回「如果有效本该拿的差额」（记为失效），但不计入下面已发的比例；有效的人按下面有效用户中的最高比例算差额。
 */
export function buyRewardSettleSplit(chain: readonly number[], valid: readonly boolean[]): { diff: number; valid: boolean }[] {
  let paid = 0
  return chain.map((rate, i) => {
    const capped = Math.min(Math.max(rate, 0), BUY_REWARD_CAP)
    const diff = capped > paid ? capped - paid : 0
    const ok = valid[i] !== false
    if (ok) paid = Math.max(paid, capped)
    return { diff, valid: ok }
  })
}

/** 按差额比例算金额（分），四舍五入到分 */
export const buyRewardCents = (buyCents: number, diffPct: number) => Math.round(buyCents * diffPct / 100)
