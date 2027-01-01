import { COMPANION_REWARD, TRIBE_REWARD } from './game-data'
export const TRIBE_TIERS = Object.values(TRIBE_REWARD).map((tier, index) => ({
  level: index + 1, name: ['一阶部族', '二阶部族', '三阶部族'][index], short: ['一', '二', '三'][index], companions: tier.direct, members: tier.members, rate: tier.rate,
}))
export function tribeTier(companions: number, members: number) {
  return [...TRIBE_TIERS].reverse().find(t => companions >= t.companions && members >= t.members) ?? null
}
/**
 * 一次传承给我带来的奖励。奖励基数是成员的修炼增长（USDT 分），奖励发蟠桃，1 蟠桃 = 1 USDT，所以金额数字相同。
 * lineLevel：这条线上、我和这位成员之间最高的部族阶位（0 = 没有人入阶）。部族奖励按级差算：我的比例减去线上已发的比例。
 */
export function rewardParts(profitCents: number, generation: number, level: number, lineLevel = 0) {
  if (!Number.isSafeInteger(profitCents) || profitCents <= 0) return []
  const parts: { type: 'companion' | 'tribe'; rate: number; amountCents: number; lineRate?: number }[] = []
  const companionRate = [0, ...Object.values(COMPANION_REWARD)][generation] ?? 0
  if (companionRate) parts.push({ type: 'companion', rate: companionRate, amountCents: Math.floor((profitCents * companionRate + 50) / 100) })
  const tier = TRIBE_TIERS.find(t => t.level === level)
  const lineRate = TRIBE_TIERS.find(t => t.level === lineLevel)?.rate ?? 0
  const rate = tier ? Math.max(0, tier.rate - lineRate) : 0
  if (rate) parts.push({ type: 'tribe', rate, amountCents: Math.floor((profitCents * rate + 50) / 100), ...(lineRate ? { lineRate } : {}) })
  return parts.filter(p => p.amountCents > 0)
}
/** 同行者（一代、二代）之后是部族成员 */
/** 同行者有几代：跟着同行奖励表走（现在两代） */
export const COMPANION_DEPTH = Object.keys(COMPANION_REWARD).length
export const GEN_CN = ['', '一代', '二代', '三代', '四代']
export const generationName = (generation: number) => generation >= 1 && generation <= COMPANION_DEPTH ? `${GEN_CN[generation]}同行者` : '部族成员'
export const shortUid = (id: string) => `${id.slice(0, 8)}…`
export const profileTime = (time: string) => new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(time))
export const LEDGER_LABELS: Record<string, string> = { summon_missed: '未确认召唤', untrained: '未修炼', withdraw: '提现', withdraw_refund: '提现退回', withdraw_fee: '提现手续费', usdt_transfer_fee: '转账手续费', welcome: '新手赠送', summon: '召唤成功', adopt: '历史契约', contract: '历史契约', cycle: '修炼消耗', inherit: '传承所得', deposit: '充值', overdue_comp: '逾期补偿', penalty: '延期罚款', gas: '确认收款 Gas 费', summon_lock: '召唤暂扣', summon_return: '召唤退还', summon_bonus: '累计召唤奖励', companion: '同行奖励', tribe: '部族奖励', recharge: '购买蟠桃', buy_pay: '购买蟠桃支付', summon_pay: '修炼值支付', summon_forfeit: '逾期违约', transfer_out: '转账', transfer_in: '收到转账', reward_transfer: '战绩划转', transfer_fee: '划转手续费', reward_claim: '领取团队奖励', buy_reward_claim: '领取部族购桃奖励', claim_fee: '领取奖励 Gas 费' }
export type ProfileSummary = {
  /** direct = 一代同行者有效人数（部族晋升看这个）；companions = 各代同行者里的有效人数 */
  inviteCode: string; direct: number; companions: number; members: number; level: number;
  /** 总人数（含未达标），只用于展示；门槛和奖励仍看上面的有效人数 */
  companionsTotal: number; membersTotal: number;
  companionCents: number; tribeCents: number; todayCents: number; totalCents: number;
}
export type RewardRecord = {
  id: string; rewardType: 'companion' | 'tribe'; relationshipGeneration: number | null;
  tribeLevel: number | null; rewardRate: number; sourceUserId: string;
  sourceProfitCents: number; amountCents: number; createdAt: string;
  /** 已结算的：奖励产生的时刻（createdAt 是 18:00 结算时刻） */
  earnedAt?: string;
  /** 18:00 结算时不是有效用户：这笔按规则失效（只留记录，不计入累计） */
  voided?: true;
  /** 部族奖励：待结算时记下的 18:00 到账时刻与级差扣减比例 */
  settleAt?: string;
  /** 部族奖励按级差算时，线上已经发掉的比例；没有则不写 */
  lineRate?: number;
}
export type MemberRecord = { uid: string; /** 成员自己起的用户名；没有则显示默认名 */ nickname?: string; joinedAt: string; days: number; valid?: boolean; generation?: number; /** 这条线上、我和这位成员之间最高的部族阶位（级差用）；没有则按 0 */ lineLevel?: number; /** 成员自己的部族阶位（账户级别）；没有则未入阶 */ level?: number; /** 成员自己设置的头像；没有则显示默认图标 */ avatar?: string; /** 这位成员累计为我带来的奖励（分） */ rewardCents?: number; /** 这位成员自己部族里的人数（他下面所有层级的成员） */ tribeSize?: number; /** 其中的有效用户人数；只对同行者（一代、二代）提供，后端没给就不显示 */ validTribeSize?: number; /** 邀请这位成员的人（钱包地址）：一代同行者是你本人，不填 */ parent?: string; /** 这位成员属于你哪位一代同行者的那条线（钱包地址）；一代同行者自己不填 */ line?: string }
/** currency 缺省为蟠桃；usdt 记录显示为 USDT */
/** 充值/提现的链上状态：confirming 确认中 · credited 已到账 · rejected 未入账 · processing 处理中 · sent 已转出 · done 已到账 · failed 失败（已退回） */
export type AssetStatus = 'confirming' | 'credited' | 'rejected' | 'processing' | 'sent' | 'done' | 'failed'
/** 充值/提现状态的文字和颜色档 */
export const ASSET_STATUS: Record<AssetStatus, { label: string; tone: 'wait' | 'ok' | 'bad' }> = {
  confirming: { label: '确认中', tone: 'wait' }, credited: { label: '已到账', tone: 'ok' }, rejected: { label: '未入账', tone: 'bad' },
  processing: { label: '处理中', tone: 'wait' }, sent: { label: '已转出', tone: 'wait' }, done: { label: '已到账', tone: 'ok' }, failed: { label: '失败 · 已退回', tone: 'bad' },
}
export type AccountRecord = { id: string; kind: string; amountCents: number; createdAt: string; description: string; currency?: 'peach' | 'usdt' | 'real' | 'real_usdt' | 'reward'; status?: AssetStatus; txHash?: string; to?: string; confirmations?: number; reason?: string; parts?: { companion: number; tribe: number } }
export type ProfileList = { rewards: RewardRecord[]; members: MemberRecord[]; records: AccountRecord[]; hasMore: boolean }

/**
 * 团队奖励待领取里，同行和部族各多少：上次领取之后结算进来的同行 / 部族奖励（记录从新到旧）。
 * 同行按记录相加（不超过总数），剩下的算部族，两者加起来一定等于待领取总数。
 */
export function teamRewardParts(records: readonly AccountRecord[], total: number): { companion: number; tribe: number } {
  let companion = 0
  for (const r of records) {
    if (r.kind === 'reward_claim') break
    if (r.kind === 'companion' && r.amountCents > 0) companion += r.amountCents
  }
  companion = Math.min(Math.max(companion, 0), Math.max(total, 0))
  return { companion, tribe: Math.max(total, 0) - companion }
}
/** 领取团队奖励累计付了多少蟠桃 Gas（分） */
export function claimGasTotal(records: readonly AccountRecord[]): number {
  return records.reduce((sum, r) => r.kind === 'claim_fee' ? sum + Math.abs(r.amountCents) : sum, 0)
}
