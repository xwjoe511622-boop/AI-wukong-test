import { createPreview, isPreview, transition as cultivate, endsAt, phase, quote, settlement, custodyQuote, shownDays, trainedDays, money, dateTime, RULES, type Action as CultivationAction, type Contract } from './cultivation-preview'
import { initialPreview, parsePreview, transition as summon, costCents, lockCents, matchAt, resultAt, castEnd, CAST_WINDOW_MINUTES, REMIND_BEFORE_MINUTES, type PreviewAction, type Entry } from './summon-preview'
import { AI_CUSTODY_FEE_PCT, GAS_FEE_PCT, banHoursFor, SUMMON_BONUS, LEVEL_BY_ID, PAYMENT_WINDOW_HOURS, PAYMENT_MINUTES, PEACH_NAME, PREVIEW_ONLY, USDT_NAME } from './game-data'
import { DEPOSIT_CONFIRMATIONS, DEPOSIT_MIN_CENTS, WITHDRAW_FEE_CENTS, WITHDRAW_MIN_CENTS, isBscAddress } from './deposit'
import { COUNTERPARTY_DELAY_MS, PAYMENT_WINDOW_MS, PAY_AFTER_RESULT_MS, demoCounterparty, isTrade, liveTradeFor, nextMatchAfter, type Trade } from './trade'
import { demoAddress, isAddress, isUid, shortAddress, uidOf } from './wallet'
import { COMPANION_DEPTH, GEN_CN, rewardParts, teamRewardParts, tribeTier, type AccountRecord, type MemberRecord, type RewardRecord } from './profile-rules'
import { buyRewardRate, buyRewardSettleSplit, buyRewardCents } from './buy-reward'
import { isValidUser, nextSettle } from './valid-user'

// 换键：契约功能取消后旧存档不再载入，新存档以预置洞府开始。
export const PRODUCT_KEY = 'wukong-official-v10'
/** 真实蟠桃转账的最小单位（分）：只能按 50 个的倍数转 */
export const REAL_TRANSFER_STEP_CENTS = 1_000
/** 购买蟠桃：数量必须是 10 的倍数 */
export const BUY_PEACH_STEP_CENTS = 1_000
/** 用户名的长度（按字数算） */
export const NICKNAME_MIN = 2, NICKNAME_MAX = 12
export type DemoMember = MemberRecord & { generation: number }
/** 一笔部族购桃奖励：来自哪位成员的哪笔购买、你的比例、下面已发的最高比例、你拿到的差额 */
export type BuyRewardRecord = { id: string; sourceUserId: string; buyCents: number; rate: number; belowRate: number; diffRate: number; amountCents: number; createdAt: string; settleAt?: string; earnedAt?: string; voided?: true; below?: { uid: string; rate: number }[] }
/**
 * peach、usdt：召唤和修炼用的资产（预热期是体验资产）；
 * real：真实蟠桃，预热期由团队转入，可以互转；real_usdt：真实 USDT，从钱包充值进来。
 */
/** reward：待领取的团队奖励 USDT（同行、部族奖励），领取后才进乾坤袋 */
export type Currency = 'peach' | 'usdt' | 'real' | 'real_usdt' | 'reward'
export const CURRENCY_LABEL: Record<Currency, string> = { peach: PEACH_NAME, usdt: USDT_NAME, real: '蟠桃', real_usdt: 'USDT', reward: 'USDT' }
const balanceKey = (currency: Currency) => currency === 'usdt' ? 'usdt' as const : currency === 'real' ? 'realPeach' as const : currency === 'real_usdt' ? 'realUsdt' as const : currency === 'reward' ? 'rewardUsdt' as const : 'balance' as const
/** 个人地址：由玩家 ID 派生的演示地址，用于接收蟠桃与 USDT */
export const walletAddress = (playerId: string) => { const hex = playerId.replace(/[^0-9a-f]/gi, '').toLowerCase() || '0'; return `0x${hex.repeat(Math.ceil(40 / hex.length)).slice(0, 40)}` }
/** 头像只接受缩小后的图片 data URL，限制大小以免撑爆本地存档 */
export const AVATAR_MAX_CHARS = 200_000
export const isAvatar = (value: unknown): value is string => typeof value === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(value) && value.length <= AVATAR_MAX_CHARS
export const isWalletAddress = (value: string) => /^0x[0-9a-fA-F]{40}$/.test(value)
/** 站内通知：召唤结果、待支付结算、入舍、匹配到承接人、待确认收款、到账、违约 */
/** kind: asset 表示充值/提现的资产通知，通知页里单独一个分类 */
export type Notice = { id: string; title: string; body: string; at: number; href: string; read?: boolean; kind?: 'asset' }
export type ProductState = {
  /** inviteCode：7 位 UID，既是用户编号也是邀请码 */
  version: 6; playerId: string; inviteCode: string; inviter?: string;
  /** 用户自己起的名字；没起过就没有 */
  nickname?: string;
  /** 盈利排行榜：全站数据，由后端给；没有就是还没出榜 */
  ranking?: { rank: number; uid: string; address: string; profitCents: number }[];
  /** 召唤和修炼暂停到这个时刻：打款逾期第 2 次 48 小时；任一种第 3 次也设一个时限（真正何时恢复由后台客服决定）。暂停期间不能提前解除 */
  bannedUntil?: number;
  /** 逾期付款次数：第 1 次警告、第 2 次暂停 48 小时、第 3 次需联系客服。只有成功付款一笔才清零 */
  overdueCount?: number;
  /** 未确认召唤次数：第 1、2 次警告，第 3 次需联系客服。和逾期分开算，下一轮确认召唤就清零（成功付款也清零）；未修炼只是无效用户，不算违规 */
  missedCount?: number;
  /** 第 3 次违规是哪一种：召唤和修炼停用，要联系客服恢复 */
  needSupport?: StrikeKind;
  /** 累计召唤奖励：到手的悟空修炼值累计（USDT 分） */
  summonedCents?: number;
  /** 累计召唤奖励已发的时刻；pending 表示弹窗还没给用户看过 */
  summonBonus?: { at: number; cents: number; pending?: boolean };
  /** 邀请我进来的人的钱包地址：用户凭邀请码进来时由后端记下，前端只显示 */
  inviterAddress?: string;
  /** 往上整条线的 UID（邀请人、邀请人的邀请人……到顶），由后端下发；蟠桃可以转给这些人 */
  uplines?: string[];
  /** 邀请人的用户名（后端给） */
  inviterName?: string;
  /** 自己设置的头像（缩小后的图片 data URL）；未设置时显示默认图标 */
  avatar?: string;
  /** balance = 蟠桃（分）；usdt = USDT 余额（分） */
  balance: number; usdt: number;
  /** 待领取的团队奖励（USDT 分）：同行奖励、部族奖励先记在这里，领取时收 2% 蟠桃 Gas 才进乾坤袋。旧存档没有，按 0 算 */
  rewardUsdt?: number;
  /** 首页「新手指引」被用户手动关掉了 */
  guideHidden?: 1;
  /** 真实蟠桃（分）：预热期由团队转入，可以在用户之间互转，不参与召唤和修炼。旧存档没有这一项，按 0 算 */
  realPeach?: number;
  /** 上线前把旧存档里测试用的真实蟠桃清零过一次的记号；有这个记号就不再清 */
  realCleared?: 1;
  /** 真实 USDT（分）：从钱包充值进来。预热期只是放着，不参与召唤、购买和转账 */
  realUsdt?: number;
  entries: Entry[]; offset: number; demoOutcome: 'success' | 'refunded';
  contracts: ReturnType<typeof createPreview>['contracts']; history: ReturnType<typeof createPreview>['history'];
  records: AccountRecord[]; rewards: RewardRecord[]; members: DemoMember[]; demoSettlements: string[];
  /** 当天的团队奖励（同行 + 部族）：成员传承后先记在这里，每天 18:00 统一结算——那一刻你是有效用户才进「待领取」，否则当天这部分作废。旧存档没有，按空算 */
  pendingRewards?: RewardRecord[];
  /** 部族购桃奖励：待领取（分）。18:00 结算后进这里，点领取才进 USDT 余额；领取不收费 */
  buyRewardUsdt?: number;
  /** 部族购桃奖励：今天待结算的（成员买蟠桃时产生，带 settleAt） */
  pendingBuyRewards?: BuyRewardRecord[];
  /** 部族购桃奖励：已结算的（含按规则失效的） */
  buyRewards?: BuyRewardRecord[];
  /** 承接人与传承人交易：召唤成功后的支付结算（承接人）与传承时的收款（传承人） */
  trades: Trade[];
  notifications: Notice[];
}
export type ProductAction =
  | { type: 'summon'; action: PreviewAction }
  /** 已下线：召唤改为到点自动匹配 */
  | { type: 'summon-cast'; key: string }
  | { type: 'cultivate'; action: CultivationAction }
  | { type: 'invite'; code: string }
  | { type: 'set-name'; name: string }
  | { type: 'ack-bonus' }
  /** 把站内通知全部标为已读 */
  | { type: 'read-notifications' }
  /** 只把一条通知标为已读（首页待办里点了「本轮打款已逾期」这类提醒） */
  | { type: 'read-notification'; id: string }
  /** 设置头像；传 null 恢复默认图标 */
  | { type: 'set-avatar'; dataUrl: string | null }
  | { type: 'tick' }
  | { type: 'demo-clock'; offset: number }
  | { type: 'demo-outcome'; result: 'success' | 'refunded' }
  | { type: 'demo-network' }
  | { type: 'demo-clear-network' }
  /** generation 为 0 时自动挑下一位尚未结算的有效成员 */
  | { type: 'demo-reward'; generation: number; invalid?: boolean }
  | { type: 'transfer'; currency: Currency; amountCents: number; address: string }
  | { type: 'demo-receive'; currency: Currency; amountCents: number }
  | { type: 'withdraw'; amountCents: number; to: string }
  | { type: 'buy-peach'; amountCents: number }
  /** 领取团队奖励：待领取的同行、部族奖励一次全部进乾坤袋，Gas 2% 用蟠桃付 */
  | { type: 'reward-claim' }
  | { type: 'buy-reward-claim' }
  | { type: 'demo-buy-reward' }
  /** 关掉首页的新手指引 */
  | { type: 'hide-guide' }
  /** 平台内转账：按对方钱包地址转蟠桃或 USDT */
  /** 蟠桃按对方的 7 位 UID 转（to 是 UID） */
  | { type: 'transfer-to'; currency: Currency; amountCents: number; to: string }
  /** 承接人：从 USDT 余额向传承人支付修炼值 */
  | { type: 'trade-pay'; id: string }
  /** 传承人：核实到账后确认收款，完成传承所得 */
  | { type: 'trade-confirm'; id: string }
  /** 仅演示：让对方立即完成操作（支付结算 / 确认到账），或让传承中的悟空立即匹配到承接人 */
  /** 充值到账：txHash 为链上交易哈希，演示模式以 demo- 开头 */
  | { type: 'deposit'; amountCents: number; txHash: string }
  /** 托管钱包：链上检测到一笔转入专属地址的 USDT，还在等区块确认（confirmations 为当前确认数） */
  | { type: 'deposit-seen'; amountCents: number; txHash: string; confirmations: number }
  /** 托管钱包：提现的处理进度。sent 已转出（带交易哈希）· done 链上到账 · failed 失败（退回余额） */
  | { type: 'withdraw-update'; id: string; status: 'sent' | 'done' | 'failed'; txHash?: string; reason?: string }
  | { type: 'demo-counterparty'; id: string }
  /** 演示：我是传承人，承接人逾期未支付 */
  | { type: 'demo-counterparty-overdue'; id: string }
  | { type: 'demo-match'; contractId: string }
  /** 仅预览页的测试入口：立刻送一只这个阶段、还没修炼的悟空，并补上这次修炼要用的蟠桃 */
  | { type: 'demo-trainee'; stage: Contract['stage'] }
// 初始洞府：除无极大圣外每个仙境各一只，刚完成第一天修炼。
const STARTER_STAGES = ['stone_spirit', 'spirit_monkey', 'wukong', 'battle_wukong', 'great_sage', 'destiny_sage'] as const
function starterContracts(now: number): Contract[] {
  const started = now - 0.3 * 86400000
  return STARTER_STAGES.map(stage => {
    const completed = 1
    return {
      id: `starter-${stage}`,
      stage,
      principal: LEVEL_BY_ID[stage].rangeMin * 100,
      started,
      completed,
      trainingCompletedAt: completed === RULES[stage].days ? started + 120000 : undefined,
    }
  })
}
/**
 * 示例部族 320 人：一代同行者 32、二代同行者 88、三代 100、更深层 100；每 16 人中 1 人本周期没召唤、洞府也没有悟空，不算有效用户（有效一代同行者 30、有效成员 300，达到部族Ⅲ阶）。
 * 每人都有真实的邀请关系（parent）和所属的线（line，即属于哪位一代同行者），部族人数、有效人数按这棵树算出来，前后对得上。
 * 越靠前的人邀请得越多，方便看排序。加入时间错开在近 30 天内。二代及更深层里，有的上线自己已经入阶（lineLevel），用来看级差。
 */
/** 示例一代同行者的名字：各不相同，方便在「各条线情况」里分清是哪条线 */
const DEMO_NAMES = ['青云', '紫霞', '赤焰', '玄武', '白泽', '金蝉', '星河', '流云', '踏雪', '凌风', '听澜', '惊鸿', '墨竹', '烈阳', '碧落', '长庚', '归鹤', '寒江', '飞羽', '松涛', '月白', '霜降', '南山', '北斗', '晴川', '远岫', '扶摇', '鹿鸣', '清商', '沧浪', '朝露', '暮雪']
function sampleMembers(now: number): DemoMember[] {
  const generationOf = (index: number) => index < 32 ? 1 : index < 120 ? 2 : index < 220 ? 3 : index < 270 ? 4 : index < 300 ? 5 : 6
  const list: DemoMember[] = []
  for (let index = 0; index < 320; index++) {
    const generation = generationOf(index)
    const lineLevel = generation === 1 ? 0 : index % 7 === 0 ? 2 : index % 3 === 0 ? 1 : 0
    // 成员自己的部族阶位（成员列表上的「账户级别」）
    const level = index % 23 === 0 ? 2 : index % 9 === 0 ? 1 : 0
    // 上一代里挑一位当邀请人：越靠前的人分到的越多
    const above = list.filter(m => m.generation === generation - 1)
    const pick = (n: number, k: number) => Math.min(n - 1, Math.floor(Math.pow(k, 1.8) * n))
    const parentMember = generation === 1 ? undefined : above[pick(above.length, ((index * 37) % 97) / 97)]
    const line = parentMember ? (parentMember.line ?? parentMember.uid) : undefined
    list.push({ uid: demoAddress(`member-${index + 1}`), ...(generation === 1 ? { nickname: DEMO_NAMES[index] } : {}), generation, tribeSize: 0, ...(parentMember ? { parent: parentMember.uid, line } : {}), ...(lineLevel ? { lineLevel } : {}), ...(level ? { level } : {}), joinedAt: new Date(now - ((index * 37) % 30) * 86400000 - ((index * 53) % 24) * 3600000).toISOString(), days: (index * 37) % 30, valid: index % 16 !== 15 })
  }
  // 部族人数 = 这个人下面所有层级的人数；同行者（一代、二代）另给其中的有效人数
  const children = new Map<string, DemoMember[]>()
  for (const m of list) if (m.parent) children.set(m.parent, [...children.get(m.parent) ?? [], m])
  const below = (uid: string): DemoMember[] => (children.get(uid) ?? []).flatMap(c => [c, ...below(c.uid)])
  for (const m of list) {
    const all = below(m.uid)
    m.tribeSize = all.length
    if (m.generation <= COMPANION_DEPTH) m.validTribeSize = all.filter(x => x.valid !== false).length
  }
  return list
}
/** 新存档的初始内容：从零开始，不赠送余额，不预置悟空和成员 */
export type ProductSeed = { balance: number; usdt: number; starters?: boolean }
export const defaultSeed = (): ProductSeed => ({ balance: 0, usdt: 0 })
export function createProduct(now: number, playerId: string, seed: ProductSeed = defaultSeed()): ProductState {
  return { version: 6, realCleared: 1, playerId, inviteCode: uidOf(playerId), balance: seed.balance, usdt: seed.usdt, entries: [], contracts: seed.starters ? starterContracts(now) : [], history: [], records: [], rewards: [], members: [], demoSettlements: [], trades: [], notifications: [], offset: 0, demoOutcome: 'success' }
}
/**
 * 18:00 到点：结算当天的团队奖励（同行奖励 + 部族奖励）。
 * 结算那一刻是有效用户才发进「待领取」；不是有效用户，当天这部分作废（不补发），并发一条通知。
 */
/** 部族购桃奖励 18:00 结算：那一刻是有效用户 → 进「部族购桃奖励 · 待领取」；不是 → 当天按规则失效（只留记录） */
type Lost = Map<number, { team: number; buy: number }>
const addLost = (lost: Lost, at: number, part: 'team' | 'buy', cents: number) => { const v = lost.get(at) ?? { team: 0, buy: 0 }; v[part] += cents; lost.set(at, v) }
/** 按此刻的部族重算你这一笔：比例按此刻你的部族有效人数；下面的人无效就不占比例 */
function final(state: ProductState, r: BuyRewardRecord): BuyRewardRecord {
  if (!r.below) return r
  const validBy = new Map(state.members.map(m => [m.uid, m.valid !== false]))
  const rate = buyRewardRate(state.members.filter(m => m.valid !== false).length)
  const split = buyRewardSettleSplit([...r.below.map(b => b.rate), rate], [...r.below.map(b => validBy.get(b.uid) ?? true), true])
  const diff = split.at(-1)!.diff
  return { ...r, rate, belowRate: rate - diff, diffRate: diff, amountCents: buyRewardCents(r.buyCents, diff) }
}
function settleBuy(state: ProductState, now: number, lost: Lost): ProductState {
  const due = (state.pendingBuyRewards ?? []).filter(r => Date.parse(r.settleAt ?? r.createdAt) <= now)
  if (!due.length) return state
  let next: ProductState = { ...state, pendingBuyRewards: (state.pendingBuyRewards ?? []).filter(r => !due.includes(r)) }
  const groups = new Map<number, BuyRewardRecord[]>()
  for (const r of due) { const at = Date.parse(r.settleAt ?? r.createdAt); groups.set(at, [...(groups.get(at) ?? []), r]) }
  for (const [at, list] of [...groups].sort((a, b) => a[0] - b[0])) {
    const valid = isValidUser(next.entries, next.contracts, at, next.trades)
    // 按 18:00 那一刻的有效用户重算差额：下面无效的人不占比例；重算后为 0 的不留记录
    const settled = list.map(r => final(next, r)).filter(r => r.amountCents > 0).map(({ settleAt: _s, below: _b, ...r }) => ({ ...r, earnedAt: r.createdAt, createdAt: new Date(at).toISOString(), ...(valid ? {} : { voided: true as const }) }))
    const total = settled.reduce((sum, r) => sum + r.amountCents, 0)
    next = { ...next, buyRewards: [...settled, ...(next.buyRewards ?? [])].slice(0, 2_000) }
    if (valid) next = { ...next, buyRewardUsdt: (next.buyRewardUsdt ?? 0) + total }
    else addLost(lost, at, 'buy', total)
  }
  return next
}
function settleTribe(state: ProductState, now: number, lost: Lost): ProductState {
  const due = (state.pendingRewards ?? []).filter(r => Date.parse(r.settleAt ?? r.createdAt) <= now)
  if (!due.length) return state
  let next: ProductState = { ...state, pendingRewards: (state.pendingRewards ?? []).filter(r => !due.includes(r)) }
  // 按结算时刻分组：同一个 18:00 只判定一次有效
  const groups = new Map<number, RewardRecord[]>()
  for (const r of due) { const at = Date.parse(r.settleAt ?? r.createdAt); groups.set(at, [...(groups.get(at) ?? []), r]) }
  for (const [at, list] of [...groups].sort((a, b) => a[0] - b[0])) {
    const valid = isValidUser(next.entries, next.contracts, at, next.trades)
    if (!valid) {
      const lost_ = list.reduce((sum, r) => sum + r.amountCents, 0)
      next = { ...next, rewards: [...list.map(({ settleAt: _s, ...r }) => ({ ...r, earnedAt: r.createdAt, createdAt: new Date(at).toISOString(), voided: true }) as RewardRecord), ...next.rewards] }
      addLost(lost, at, 'team', lost_)
      continue
    }
    for (const r of list) {
      const { settleAt: _s, ...reward } = r
      const lineRate = r.lineRate
      next = { ...next, rewardUsdt: (next.rewardUsdt ?? 0) + r.amountCents, rewards: [{ ...reward, earnedAt: r.createdAt, createdAt: new Date(at).toISOString() }, ...next.rewards] }
      next = r.rewardType === 'tribe'
        ? record(next, 'tribe', r.amountCents, `18:00 部族奖励结算：成员 ${shortAddress(r.sourceUserId)} 传承完成，修炼利润 ${money(r.sourceProfitCents)} USDT；部族奖励比例 ${r.rewardRate}%${lineRate ? `（本阶 ${r.rewardRate + lineRate}% − 线上已发 ${lineRate}%）` : ''}，发 ${money(r.amountCents)} USDT，待领取。`, at, 'reward')
        : record(next, 'companion', r.amountCents, `18:00 同行奖励结算：成员 ${shortAddress(r.sourceUserId)} 传承完成，修炼利润 ${money(r.sourceProfitCents)} USDT；${r.relationshipGeneration === 1 ? '一代' : '二代'}同行奖励 ${r.rewardRate}%，发 ${money(r.amountCents)} USDT，待领取。`, at, 'reward')
    }
  }
  return next
}
/**
 * 收 Gas 费（平台对召唤收取的费用）：这只悟空传承利润的 GAS_FEE_PCT（2%），先扣蟠桃；蟠桃不够的部分从 USDT 扣（这时 USDT 里已经有这次到账的钱）。
 * 两部分各记一条资产明细。返回实际扣了多少。
 */
/** 领取团队奖励的 Gas：领取金额的 2%，用蟠桃付（1 蟠桃 = 1 USDT），不足 0.01 按 0.01 收 */
export const REWARD_CLAIM_FEE_PCT = 2
export const rewardClaimFee = (amountCents: number) => amountCents > 0 ? Math.ceil(amountCents * REWARD_CLAIM_FEE_PCT / 100) : 0
/** 确认收款的 Gas 费：盈利的 2%（蟠桃，1 蟠桃 = 1 USDT），没盈利不收 */
export const gasFor = (profitCents: number) => profitCents > 0 ? Math.round(profitCents * GAS_FEE_PCT / 100) : 0
/** 资产通知点了去「我的资产」 */
const ASSET_HREF = '/me/wallet'
function record(state: ProductState, kind: string, amountCents: number, description: string, now: number, currency: Currency = 'peach'): ProductState {
  return { ...state, records: [{ id: `${now}-${state.records.length}-${kind}`, kind, amountCents, description, createdAt: new Date(now).toISOString(), ...(currency !== 'peach' ? { currency } : {}) }, ...state.records] }
}
/** 加一条站内通知；同一件事只通知一次，最多保留 60 条 */
function notify(state: ProductState, id: string, title: string, body: string, at: number, href: string, kind?: Notice['kind']): ProductState {
  if (state.notifications.some(n => n.id === id)) return state
  return { ...state, notifications: [{ id, title, body, at, href, ...(kind ? { kind } : {}) }, ...state.notifications].slice(0, 60) }
}
const tradeLink = (id: string) => `/me/trades/${encodeURIComponent(id)}`
function summonedContract(entry: Entry): Contract {
  // 进洞府时还没修炼过：之后每天自己点修炼，点了才扣当天的蟠桃、才有当天的修炼加成
  return { id: `summon-${entry.key}`, stage: entry.stage, principal: entry.amount ?? costCents(entry.stage), started: resultAt(entry), completed: 0, trainedDays: [] }
}
const updateTrade = (state: ProductState, id: string, patch: Partial<Trade>): ProductState => ({ ...state, trades: state.trades.map(t => t.id === id ? { ...t, ...patch } : t) })
/** 修炼周期结束的时刻：此后等下一轮同阶段召唤匹配承接人（不管中间点了几次修炼） */
/** 什么时候可以进入传承匹配：修炼完成；有延期的话还要等缴清罚款 */
const maturedAt = (c: Contract, now: number) => Math.max(endsAt(c, now), c.penaltyPaidAt ?? 0)

/** 传承人已确认到账：承接人交易完成，悟空进入洞府（生命周期仍从召唤成功时刻起算） */
/** 到手的悟空修炼值累计（USDT 分）：现在洞府里的和已经传承出去的都算，每只只算一次 */
export const summonedTotal = (state: Pick<ProductState, 'contracts' | 'history'>) => [...state.contracts, ...state.history].reduce((sum, c) => sum + c.principal, 0)
/** 账户是否在限制期内（召唤成功却逾期未支付） */
/** 第几次起需要联系客服 */
export const SUPPORT_STRIKE = 3
export type StrikeKind = 'overdue' | 'missed'
/** 记一次违规：未确认召唤和逾期付款各算各的次数，按次数处罚：第 2 次只有逾期付款暂停 48 小时；第 3 次起任一种都要联系客服 */
function addStrike(next: ProductState, kind: StrikeKind, at: number): { next: ProductState; count: number; hours: number } {
  const field = kind === 'overdue' ? 'overdueCount' : 'missedCount'
  const count = (next[field] ?? 0) + 1
  const hours = count >= SUPPORT_STRIKE ? banHoursFor(3) : count === 2 && kind === 'overdue' ? banHoursFor(2) : 0
  next = { ...next, [field]: count, ...(count >= SUPPORT_STRIKE ? { needSupport: kind } : {}) }
  if (hours) next = pauseAll(next, at, at + hours * 3_600_000)
  return { next, count, hours }
}
/** 第 1、2 次之后提醒「接下来会怎样」 */
const nextStrikeHint = (kind: StrikeKind, count: number) => kind === 'missed'
  ? (count >= SUPPORT_STRIKE - 1 ? '目前仍可正常召唤和修炼。下一轮确认召唤即清零；若再未确认，将暂停召唤和修炼，需联系客服恢复。' : `下次记得开启后 ${CAST_WINDOW_MINUTES} 分钟内点「确认召唤」～`)
  : (count >= SUPPORT_STRIKE - 1 ? '暂停结束后再逾期一次，需联系客服恢复。' : `再逾期一次，召唤和修炼将暂停 ${banHoursFor(2)} 小时。`)
/** 召唤和修炼一起暂停：洞府里还没修满的悟空记下暂停时段（漏掉的天照样算漏修、收延期罚款） */
function pauseAll(next: ProductState, from: number, to: number): ProductState {
  return { ...next, bannedUntil: Math.max(next.bannedUntil ?? 0, to), contracts: next.contracts.map(c => c.finishedAt || trainedDays(c).length >= RULES[c.stage].days ? c : { ...c, pauses: [...(c.pauses ?? []), { from, to: Math.max(next.bannedUntil ?? 0, to) }] }) }
}
/** 逾期、未确认提示卡片下面那句「接下来会怎样」：按现在的次数说 */
export function strikeWarning(state: Pick<ProductState, 'overdueCount' | 'missedCount' | 'needSupport' | 'bannedUntil'> | null | undefined, kind: StrikeKind, now: number) {
  if (state?.needSupport && isBanned(state, now)) return '暂时无法召唤和修炼，请联系客服恢复。'
  const n = (kind === 'overdue' ? state?.overdueCount : state?.missedCount) ?? 0
  if (n >= 1) return `已有 ${n} 次${kind === 'overdue' ? '逾期付款' : '未确认召唤'}。${nextStrikeHint(kind, n)}`
  return kind === 'overdue' ? '下次留意打款时间哦～' : `下次记得开启后 ${CAST_WINDOW_MINUTES} 分钟内点「确认召唤」～`
}
/** 成功付款一笔：违规次数全部清零。正在暂停的不提前解除 */
function clearStrikes(next: ProductState, at: number, key: string): ProductState {
  if (!next.overdueCount && !next.missedCount) return next
  next = { ...next, overdueCount: 0, missedCount: 0, ...(isBanned(next, at) ? {} : { needSupport: undefined }) }
  return notify(next, `cleared-${key}`, '违规次数已清零', '按时付款，表现不错！之前的违规次数已全部清零。', at, '/world')
}
/** 自己往上整条线的 UID：后端下发的 uplines，再加上直接邀请人（不管存的是 UID 还是地址） */
export function uplineUids(s: Pick<ProductState, 'uplines' | 'inviter' | 'inviterAddress'>): string[] {
  const list = [...(s.uplines ?? [])]
  if (s.inviter) list.push(s.inviter)
  if (s.inviterAddress) list.push(uidOf(s.inviterAddress))
  return [...new Set(list)]
}
export const isBanned = (state: Pick<ProductState, 'bannedUntil'> | null | undefined, now: number) => !!state?.bannedUntil && now < state.bannedUntil
function payeeConfirms(state: ProductState, trade: Trade, at: number): ProductState {
  const entry = state.entries.find(e => e.key === trade.entryKey)
  let next = updateTrade(state, trade.id, { status: 'completed', confirmedAt: at })
  if (entry) {
    const contract = summonedContract(entry)
    if (![...next.contracts, ...next.history].some(c => c.id === contract.id)) {
      next = { ...next, contracts: [...next.contracts, contract] }
      // 累计召唤奖励：到手的悟空修炼值累计满 5,000 USDT，额外送 500 蟠桃，只送一次
      const total = summonedTotal(next)
      next = { ...next, summonedCents: total }
      if (!next.summonBonus && total >= SUMMON_BONUS.thresholdUsdt * 100) {
        const cents = SUMMON_BONUS.peach * 100
        next = { ...next, balance: next.balance + cents, summonBonus: { at, cents, pending: true } }
        next = record(next, 'summon_bonus', cents, `累计召唤的悟空修炼值达到 ${SUMMON_BONUS.thresholdUsdt.toLocaleString('en-US')} USDT，额外奖励 ${SUMMON_BONUS.peach} 蟠桃。`, at)
      }
    }
  }
  next = notify(next, `housed-${trade.id}`, `${LEVEL_BY_ID[trade.stage].name}已进入洞府`, '传承人已确认到账。记得每天进修炼室点修炼，没点的那天没有修炼加成。', at, `/house/room/${trade.stage}`)
  return record(next, 'summon', 0, `传承人已确认收到修炼值 ${money(trade.amountCents)} USDT，交易完成；${LEVEL_BY_ID[trade.stage].name}已进入洞府，暂扣的召唤蟠桃正式扣除。`, at)
}
/** 承接人已支付：传承人需核实到账后确认收款 */
function payerPays(state: ProductState, trade: Trade, at: number): ProductState {
  let next = updateTrade(state, trade.id, { status: 'awaiting_confirm', paidAt: at })
  if (trade.role === 'receiver') next = notify(next, `paid-${trade.id}`, `${LEVEL_BY_ID[trade.stage].name} · 承接人已支付`, `请核实到账 ${money(trade.amountCents)} USDT 后确认收款。`, at, tradeLink(trade.id))
  return { ...next, contracts: next.contracts.map(c => c.id === trade.contractId ? { ...c, finishedAt: at } : c) }
}
/** 传承人：承接人逾期未支付。对方暂扣的召唤蟠桃转给传承人，这只悟空次日优先匹配 */
function payerOverdue(state: ProductState, trade: Trade, at: number): ProductState {
  const name = LEVEL_BY_ID[trade.stage].name
  const cents = lockCents(trade.stage)
  let next = updateTrade(state, trade.id, { status: 'overdue', overdueAt: at })
  if (cents > 0) {
    next = { ...next, balance: next.balance + cents }
    next = record(next, 'overdue_comp', cents, `${name}传承：承接人逾期未支付，对方暂扣的召唤蟠桃 ${money(cents)} 已转给你；${name}次日优先匹配。`, at)
  }
  return notify(next, `payer-overdue-${trade.id}`, `${name} · 承接人逾期未支付`, cents > 0 ? `对方暂扣的 ${money(cents)} 召唤蟠桃已转给你，${name}次日优先匹配。` : `${name}次日优先匹配。`, at, tradeLink(trade.id))
}
/** 传承人：传承中的悟空匹配到承接人，开始等待承接人支付 */
function matchReceiver(state: ProductState, c: Contract, at: number): ProductState {
  // 承接人逾期后重新匹配的那一笔，用新的编号
  const again = state.trades.filter(t => t.contractId === c.id).length
  const id = again ? `inherit-${c.id}-r${again}` : `inherit-${c.id}`
  const trade: Trade = { id, role: 'receiver', stage: c.stage, amountCents: settlement(c).received, matchedAt: at, deadline: at + PAY_AFTER_RESULT_MS, counterparty: demoCounterparty(id), status: 'awaiting_payment', contractId: c.id }
  return notify({ ...state, trades: [...state.trades, trade] }, `matched-${id}`, again ? `${RULES[c.stage].name} · 已优先匹配到新的承接人` : `${RULES[c.stage].name} · 传承已匹配到承接人`, '等待对方完成支付结算，到账后会再通知你确认收款。', at, tradeLink(id))
}
/** 推进所有交易：匹配传承中的悟空、承接人逾期、模拟对方操作 */
function advanceTrades(state: ProductState, now: number): { state: ProductState; message: string } {
  let next = state
  let message = ''
  for (const c of next.contracts) {
    if (liveTradeFor(next.trades, c.id)) continue
    // 上一位承接人逾期未支付：次日优先匹配，排在当轮最前面
    const missed = next.trades.filter(t => t.contractId === c.id && t.status === 'overdue')
    if (missed.length) {
      const at = nextMatchAfter(c.stage, Math.max(...missed.map(t => t.overdueAt ?? t.deadline)))
      if (now >= at) { next = matchReceiver(next, c, at); message = `${RULES[c.stage].name}已优先匹配到新的承接人，等待对方完成支付结算。` }
      continue
    }
    if (c.finishedAt) {
      // 旧存档里已标记传承完成的悟空：视为承接人已支付，等待确认收款
      next = matchReceiver(next, c, c.finishedAt)
      next = updateTrade(next, `inherit-${c.id}`, { status: 'awaiting_confirm', paidAt: c.finishedAt })
      continue
    }
    // 还在修炼，或修完了但延期罚款没缴：不进匹配
    if (phase(c, now) !== '传承中') continue
    const at = nextMatchAfter(c.stage, maturedAt(c, now))
    if (now < at) continue
    next = matchReceiver(next, c, at)
    message = `${RULES[c.stage].name}已匹配到承接人，等待对方完成支付结算。`
  }
  for (const trade of next.trades) {
    if (trade.role === 'payer' && trade.status === 'awaiting_payment' && now >= trade.deadline) {
      next = updateTrade(next, trade.id, { status: 'overdue', overdueAt: trade.deadline })
      next = { ...next, entries: next.entries.map(e => e.key === trade.entryKey ? { ...e, status: 'forfeited' as const } : e) }
      // 每次逾期召唤蟠桃都转给对方；记违规，第 2 次（这次是逾期）暂停召唤和修炼 48 小时；第 3 次需联系客服
      const hit = addStrike(next, 'overdue', trade.deadline)
      const { count, hours } = hit
      next = hit.next
      // 提示用悟空的口吻，轻松一点；资产明细写得平实些
      const name = LEVEL_BY_ID[trade.stage].name, deadline = LEVEL_BY_ID[trade.stage].paymentDeadline
      const fun = count >= SUPPORT_STRIKE ? '悟空这回真有点生气了，暂时无法召唤和修炼，请联系客服恢复。'
        : hours ? `又迟到啦！悟空决定罚你面壁，召唤和修炼暂停 ${hours} 小时，${dateTime(next.bannedUntil!)} 恢复。成功付款一笔才能恢复有效用户。暂停结束后再逾期一次，需联系客服恢复。`
        : `成功付款一笔才能恢复有效用户。${nextStrikeHint('overdue', count)}`
      const plain = count >= SUPPORT_STRIKE ? `第 ${count} 次打款逾期，暂时无法召唤和修炼，请联系客服恢复。`
        : hours ? `第 ${count} 次打款逾期，召唤和修炼暂停 ${hours} 小时，至 ${dateTime(next.bannedUntil!)}。`
        : `第 ${count} 次打款逾期。成功付款一笔才能恢复有效用户，${nextStrikeHint('overdue', count)}`
      next = record(next, 'summon_forfeit', 0, `${name}召唤成功后未在 ${deadline} 前完成修炼值 ${money(trade.amountCents)} USDT 的打款，打款逾期，本轮召唤作废，暂扣的召唤蟠桃已转给传承人。${plain}`, trade.deadline)
      next = notify(next, `overdue-${trade.id}`, count >= SUPPORT_STRIKE ? '暂时无法召唤和修炼' : hours ? `${name} · 召唤和修炼暂停 ${hours} 小时` : `${name} · 警告：本轮打款已逾期`, `悟空等你打款等到天黑了～你没在 ${deadline} 前打款，这次召唤作废，暂扣的蟠桃已转给传承人，算是给人家的辛苦费。${fun}`, trade.deadline, tradeLink(trade.id))
      message = `${name}本轮打款已逾期，暂扣的蟠桃已转给传承人。`
    } else if (trade.role === 'payer' && trade.status === 'awaiting_confirm' && now >= (trade.paidAt ?? now) + COUNTERPARTY_DELAY_MS) {
      next = payeeConfirms(next, trade, (trade.paidAt ?? now) + COUNTERPARTY_DELAY_MS)
      message = `传承人已确认到账，${LEVEL_BY_ID[trade.stage].name}已进入洞府。`
    } else if (trade.role === 'receiver' && trade.status === 'awaiting_payment' && now >= trade.matchedAt + COUNTERPARTY_DELAY_MS) {
      next = payerPays(next, trade, trade.matchedAt + COUNTERPARTY_DELAY_MS)
      message = `承接人已支付 ${money(trade.amountCents)} USDT，请核实到账后确认收款。`
    }
  }
  return { state: next, message }
}
export function productTransition(state: ProductState, action: ProductAction, now: number): { state: ProductState; message: string } {
  if (!Number.isFinite(now)) return { state, message: '时间无效，请重新进入页面。' }
  if (action.type === 'demo-clock') return Number.isFinite(action.offset) && Math.abs(action.offset) <= 36600 * 86400000 ? { state: { ...state, offset: action.offset }, message: '仅演示：时钟已调整，不影响真实账户。' } : { state, message: '演示时钟超出范围。' }
  if (action.type === 'demo-outcome') return { state: { ...state, demoOutcome: action.result }, message: `仅演示：下一次到点模拟${action.result === 'success' ? '成功' : '失败'}，不是真实召唤结果。` }
  // 预览页测试用：清掉示例团队和它带来的奖励，回到没有团队的样子。线上网站不处理
  if (action.type === 'demo-clear-network') {
    if (!PREVIEW_ONLY) return { state, message: '当前操作不可用。' }
    return { state: { ...state, members: [], rewards: [], demoSettlements: [] }, message: '已清空示例团队。' }
  }
  if (action.type === 'demo-network') {
    // 已有带邀请关系的示例部族就不重复载入；旧版示例数据（没有邀请关系）直接换成新的
    if (state.members.length && state.members.some(m => m.parent)) return { state, message: '演示部族已载入，无需重复添加。' }
    const members = sampleMembers(now)
    return { state: { ...state, members }, message: '已载入演示部族：有效一代同行者 30 人、部族有效成员 300 人（本周期召唤过或洞府持有悟空才算有效用户），达到三阶部族；非真实用户。' }
  }
  if (action.type === 'demo-reward') {
    // invalid: true 时挑一名本周期未达标的成员，用来演示「未达标成员不产生奖励」
    const member = action.generation === 0
      ? state.members.find(m => m.valid !== false && !state.demoSettlements.includes(`v2-demo-inheritance-${m.uid}`))
      : state.members.find(m => m.generation === action.generation && (m.valid !== false) === !action.invalid) ?? (action.invalid ? state.members.find(m => m.valid === false) : undefined)
    if (!member) return { state, message: state.members.length ? '示例成员都已完成过传承。' : '请先载入演示部族。' }
    const eventId = `v2-demo-inheritance-${member.uid}`
    if (state.demoSettlements.includes(eventId)) return { state, message: '该成员的演示传承已结算，不会重复发奖。' }
    // 有效用户规则：只看你自己，不看同行者是否有效；也不在传承这一刻判断，统一在 18:00 结算时看你是不是有效用户
    const source: Contract = { id: eventId, stage: 'great_sage', principal: LEVEL_BY_ID.great_sage.rangeMin * 100, started: now - RULES.great_sage.days * 86400000, completed: RULES.great_sage.days, finishedAt: now }
    const { profit } = settlement(source)
    const tier = tribeTier(state.members.filter(m => m.generation === 1 && m.valid !== false).length, state.members.filter(m => m.valid !== false).length)
    let next = { ...state, demoSettlements: [...state.demoSettlements, eventId] }
    // 奖励发 USDT：按成员修炼利润的比例
    const parts = rewardParts(profit, member.generation, tier?.level ?? 0, member.lineLevel ?? 0)
    for (const part of parts) {
      const reward: RewardRecord = { id: `${eventId}-${part.type}`, rewardType: part.type, relationshipGeneration: member.generation, tribeLevel: part.type === 'tribe' ? tier!.level : null, rewardRate: part.rate, sourceUserId: member.uid, sourceProfitCents: profit, amountCents: part.amountCents, createdAt: new Date(now).toISOString() }
      // 同行奖励、部族奖励都不马上到账：记下来，等下一个 18:00 统一结算（那时是有效用户才发）
      next = { ...next, pendingRewards: [{ ...reward, settleAt: new Date(nextSettle(now)).toISOString(), ...(part.type === 'tribe' ? { lineRate: part.lineRate } : {}) } as RewardRecord, ...(next.pendingRewards ?? [])] }
    }
    if (!parts.length) return { state: next, message: '示例成员已完成传承。这条线上已有同阶或更高阶的部族，本次没有部族奖励（演示数据）。' }
    return { state: next, message: parts.length ? '示例成员已完成传承：团队奖励将在 18:00 统一结算，届时你是有效用户才发放（演示数据）。' : '示例成员已完成传承（演示数据）。' }
  }
  if (action.type === 'tick') {
    // 18:00 结算：团队奖励和部族购桃奖励同一时刻结算；不是有效用户时只发一条合并的失效通知
    const lost: Lost = new Map()
    let next = settleBuy(settleTribe(state, now, lost), now, lost)
    for (const [at, v] of [...lost].sort((a, b) => a[0] - b[0])) {
      const parts = [v.team && `团队 ${money(v.team)}`, v.buy && `部族购桃 ${money(v.buy)}`].filter(Boolean).join(' · ')
      next = notify(next, `reward-void-${at}`, '今日奖励已失效', `今天 18:00 结算时你不是有效用户，今日奖励已按规则失效：${parts} USDT。`, at, '/me/rewards')
    }
    let message = ''
    for (const entry of state.entries) {
      if (entry.status !== 'waiting') continue
      const level = LEVEL_BY_ID[entry.stage]
      const open = matchAt(entry)
      // 开启前 10 分钟、1 分钟各提醒一次；开启那一刻再提醒「10 分钟内确认召唤」。过了时间就不再补发
      if (!entry.summonedAt && now < castEnd(entry)) {
        for (const m of REMIND_BEFORE_MINUTES) if (now >= open - m * 60_000 && now < open) next = notify(next, `remind${m}-${entry.key}`, `${level.name}召唤 ${m} 分钟后开启`, `${level.summonStartTime} 开启后，请在 ${CAST_WINDOW_MINUTES} 分钟内点「确认召唤」，未确认将视为自动放弃本轮召唤资格，所投入的蟠桃自动失效，不予退还。`, open - m * 60_000, `/world?stage=${entry.stage}#summon-action`)
        if (now >= open) next = notify(next, `open-${entry.key}`, `${level.name}召唤已开启`, `请在 ${CAST_WINDOW_MINUTES} 分钟内点「确认召唤」，未确认将视为自动放弃本轮召唤资格，所投入的蟠桃自动失效，不予退还。`, open, `/world?stage=${entry.stage}#summon-action`)
      }
      // 10 分钟到统一揭晓；揭晓前一直是「待确认召唤 / 正在匹配」
      if (now < resultAt(entry)) continue
      // 开启后 10 分钟内没点「确认召唤」：不参与匹配，召唤蟠桃罚没（点召唤时已暂扣，不再退还）
      if (!entry.summonedAt) {
        const at = castEnd(entry)
        next = { ...next, entries: next.entries.map(e => e.key === entry.key ? { ...e, status: 'missed' as const, settledAt: at } : e) }
        next = record(next, 'summon_missed', 0, `${level.name}开启后 ${CAST_WINDOW_MINUTES} 分钟内未点「确认召唤」，本轮自动放弃，投入的 ${money(entry.paid)} 蟠桃不退还。`, at)
        // 未确认记违规：第 1、2 次警告，第 3 次需联系客服（召唤和修炼停用，时限先按 72 小时，真正恢复由客服决定）
        const hit = addStrike(next, 'missed', at)
        const strikes = hit.count
        next = hit.next
        const lost = entry.paid ? `投入的 ${money(entry.paid)} 蟠桃被悟空当路费带走啦，不退哦。` : ''
        next = strikes >= SUPPORT_STRIKE
          ? notify(next, `missed-${entry.key}`, '暂时无法召唤和修炼', `悟空又在门口白等了 ${CAST_WINDOW_MINUTES} 分钟……${lost}这已经是第 ${strikes} 次未确认召唤，悟空这回真有点生气了，请联系客服恢复召唤和修炼。`, at, '/me/support')
          : notify(next, `missed-${entry.key}`, `${level.name} · 警告：本轮召唤未确认`, `悟空等了你 ${CAST_WINDOW_MINUTES} 分钟，没等到人，先回花果山了。${lost}下一轮确认召唤即恢复有效用户。这是第 ${strikes} 次未确认召唤，${nextStrikeHint('missed', strikes)}`, at, `/world?stage=${entry.stage}`)
        message = `${level.name}未在 ${CAST_WINDOW_MINUTES} 分钟内召唤，本轮未参与匹配。`
        continue
      }
      // 结果在 10 分钟到时公布；支付倒计时从这一刻起算
      const published = resultAt(entry)
      const result = summon({ ...initialPreview(), balance: next.balance, entries: next.entries }, { type: 'settle', key: entry.key, result: next.demoOutcome, now: published })
      const settled = result.state.entries.find(e => e.key === entry.key)!
      next = { ...next, balance: result.state.balance, entries: result.state.entries }
      message = result.message
      if (settled.status === 'success') {
        // 召唤成功即进入承接人与传承人交易：承接人须在支付期内向系统匹配的传承人完成支付结算，传承人确认到账后悟空进入洞府
        const contract = summonedContract(entry)
        const id = `pay-${entry.key}`
        if (!next.trades.some(t => t.id === id)) next = { ...next, trades: [...next.trades, { id, role: 'payer', stage: entry.stage, amountCents: contract.principal, matchedAt: published, deadline: published + PAY_AFTER_RESULT_MS, counterparty: demoCounterparty(id), status: 'awaiting_payment', entryKey: entry.key }] }
        next = record(next, 'summon', 0, `${level.name}召唤成功，${entry.paid ? `暂扣的 ${money(entry.paid)} 召唤蟠桃将在进洞府时正式扣除` : '本阶段不消耗蟠桃'}；请在 ${PAYMENT_MINUTES} 分钟内完成修炼值 ${money(contract.principal)} USDT 的支付结算。`, published)
        next = notify(next, `won-${id}`, `${level.name}召唤成功`, `请在 ${PAYMENT_MINUTES} 分钟内完成 ${money(contract.principal)} USDT 的支付结算，逾期暂扣的蟠桃全部转给传承人。`, published, tradeLink(id))
        message = `${level.name}召唤成功！请在 ${PAYMENT_MINUTES} 分钟内完成支付结算。`
      } else {
        next = record(next, 'summon_return', entry.paid, '召唤失败，暂扣的召唤蟠桃全额退还，可继续参与后续召唤。', published)
        next = notify(next, `lost-${entry.key}`, `${level.name} · 本轮召唤失败`, '暂扣的蟠桃已全额退还，可继续参与后续召唤。', published, `/world?stage=${entry.stage}`)
      }
    }
    const advanced = advanceTrades(next, now)
    return { state: advanced.state, message: advanced.message || message }
  }
  // 召唤改为一步：截止前点一次，到点系统自动匹配，不需要再点
  // 开启后 10 分钟内点「确认召唤」：参与本轮匹配，10 分钟到统一公布结果（不分先后）
  if (action.type === 'summon-cast') {
    const entry = state.entries.find(e => e.key === action.key)
    if (!entry || entry.status !== 'waiting') return { state, message: '没有待召唤的场次。' }
    if (entry.summonedAt) return { state, message: '已确认召唤，等待结果公布。' }
    if (now < matchAt(entry)) return { state, message: `${LEVEL_BY_ID[entry.stage].summonStartTime} 开启后才能确认召唤。` }
    if (now >= castEnd(entry)) return { state, message: `已超过 ${CAST_WINDOW_MINUTES} 分钟，本轮无法召唤。` }
    let next: ProductState = { ...state, entries: state.entries.map(e => e.key === entry.key ? { ...e, summonedAt: now } : e) }
    // 确认召唤：未确认召唤的次数清零（逾期次数要成功付款才清零）。正在暂停的不提前解除
    const cleared = !!state.missedCount
    if (cleared) {
      next = { ...next, missedCount: 0, ...(next.needSupport === 'missed' && !isBanned(next, now) ? { needSupport: undefined } : {}) }
      next = notify(next, `missed-cleared-${entry.key}`, '未确认次数已清零', '这轮按时确认召唤啦，之前的未确认召唤次数已清零。', now, '/world')
    }
    return { state: next, message: cleared ? '已确认召唤，之前的未确认召唤次数已清零。正在为你寻找传承人。' : '已确认召唤，正在为你寻找传承人。' }
  }
  if (action.type === 'trade-pay') {
    const trade = state.trades.find(t => t.id === action.id)
    if (!trade || trade.role !== 'payer' || trade.status !== 'awaiting_payment') return { state, message: '这笔交易当前无需支付结算。' }
    if (now >= trade.deadline) return { state, message: '已超过支付期限。' }
    if (state.usdt < trade.amountCents) return { state, message: 'USDT 余额不足，无法完成支付结算。请先补足 USDT。' }
    let next = payerPays({ ...state, usdt: state.usdt - trade.amountCents }, trade, now)
    // 打款成功：违规次数全部清零（正在暂停的不提前解除）
    const cleared = !!(state.overdueCount || state.missedCount)
    next = clearStrikes(next, now, trade.id)
    next = record(next, 'summon_pay', -trade.amountCents, `${LEVEL_BY_ID[trade.stage].name}召唤：向传承人 ${shortAddress(trade.counterparty.uid)} 支付修炼值 ${money(trade.amountCents)} USDT，等待传承人确认到账。`, now, 'usdt')
    return { state: next, message: `已支付 ${money(trade.amountCents)} USDT，等待传承人确认到账。${cleared ? '表现不错，之前的违规次数已清零。' : ''}` }
  }
  if (action.type === 'trade-confirm') {
    const trade = state.trades.find(t => t.id === action.id)
    if (!trade || trade.role !== 'receiver' || trade.status !== 'awaiting_confirm') return { state, message: '这笔交易当前无需确认收款。' }
    const contract = state.contracts.find(c => c.id === trade.contractId)
    if (!contract) return { state, message: '这只悟空已归档。' }
    const input = { version: 2 as const, balance: state.balance, contracts: state.contracts, history: state.history }
    const result = cultivate(input, { type: 'claim', id: contract.id }, now)
    if (result.state === input) return { state, message: result.message }
    const amounts = settlement(contract)
    // Gas 费：盈利的 2%，只用蟠桃付；蟠桃不够就不能确认收款（不扣 USDT），钱也不会到账
    const gasCents = gasFor(amounts.profit)
    if (state.balance < gasCents) return { state, message: `${PEACH_NAME}不足：确认收款需要 ${money(gasCents)} ${PEACH_NAME} Gas，你现在有 ${money(state.balance)}。` }
    let next: ProductState = { ...state, usdt: state.usdt + amounts.received, contracts: result.state.contracts, history: result.state.history }
    next = updateTrade(next, trade.id, { status: 'completed', confirmedAt: now })
    next = notify(next, `settled-${trade.id}`, `${RULES[contract.stage].name} · 传承所得已到账`, `${money(amounts.received)} USDT 已转入乾坤袋。`, now, '/me/wallet')
    next = record(next, 'inherit', amounts.received, `${RULES[contract.stage].name} · ${dateTime(contract.started)}召唤。已确认收到承接人的支付款：修炼值 ${money(contract.principal)} USDT，修炼增长 ${money(amounts.profit)} USDT，${amounts.custodyFee ? `AI Agent 服务费 ${money(amounts.custodyFee)} USDT，` : ''}本次传承所得 ${money(amounts.received)} USDT，已转入乾坤袋。`, now, 'usdt')
    if (gasCents) {
      next = { ...next, balance: next.balance - gasCents, history: next.history.map(h => h.id === contract.id ? { ...h, gasPaid: { peach: gasCents, usdt: 0 } } : h) }
      next = record(next, 'gas', -gasCents, `${RULES[contract.stage].name}传承 · Gas 费：盈利 ${money(amounts.profit)} USDT 的 ${GAS_FEE_PCT}%，扣 ${money(gasCents)} ${PEACH_NAME}。`, now)
    }
    return { state: next, message: `已确认收款，传承所得 ${money(amounts.received)} USDT 已转入乾坤袋${gasCents ? `，扣 Gas ${money(gasCents)} ${PEACH_NAME}` : ''}。` }
  }
  if (action.type === 'demo-counterparty') {
    const trade = state.trades.find(t => t.id === action.id)
    if (trade?.role === 'payer' && trade.status === 'awaiting_confirm') return { state: payeeConfirms(state, trade, now), message: `仅演示：传承人已确认到账，${LEVEL_BY_ID[trade.stage].name}已进入洞府。` }
    if (trade?.role === 'receiver' && trade.status === 'awaiting_payment') return { state: payerPays(state, trade, now), message: '仅演示：承接人已支付，请核实到账后确认收款。' }
    return { state, message: '这笔交易当前不需要对方操作。' }
  }
  if (action.type === 'demo-counterparty-overdue') {
    const trade = state.trades.find(t => t.id === action.id)
    if (trade?.role !== 'receiver' || trade.status !== 'awaiting_payment') return { state, message: '这笔交易当前不需要对方操作。' }
    return { state: payerOverdue(state, trade, now), message: `仅演示：承接人逾期未支付，召唤蟠桃已转给你，${LEVEL_BY_ID[trade.stage].name}次日优先匹配。` }
  }
  if (action.type === 'demo-trainee') {
    if (!PREVIEW_ONLY || !Object.hasOwn(RULES, action.stage)) return { state, message: '' }
    const rule = RULES[action.stage]
    const contract: Contract = { id: `demo-${action.stage}-${now}`, stage: action.stage, principal: rule.rangeMin * 100, started: now, completed: 0, trainedDays: [] }
    return { state: { ...state, balance: state.balance + rule.daily, contracts: [...state.contracts, contract] }, message: `仅测试：送来一只待修炼的${rule.name}` }
  }
  if (action.type === 'demo-match') {
    const c = state.contracts.find(item => item.id === action.contractId)
    if (!c || phase(c, now) !== '传承中' || now < maturedAt(c, now) || liveTradeFor(state.trades, c.id)) return { state, message: '这只悟空当前不在等待匹配。' }
    return { state: matchReceiver(state, c, now), message: `仅演示：${RULES[c.stage].name}已匹配到承接人，等待对方完成支付结算。` }
  }
  if (action.type === 'read-notification') return state.notifications.some(n => n.id === action.id && !n.read) ? { state: { ...state, notifications: state.notifications.map(n => n.id === action.id ? { ...n, read: true } : n) }, message: '' } : { state, message: '' }
  if (action.type === 'read-notifications') return state.notifications.some(n => !n.read) ? { state: { ...state, notifications: state.notifications.map(n => n.read ? n : { ...n, read: true }) }, message: '' } : { state, message: '' }
  if (action.type === 'set-avatar') {
    if (action.dataUrl === null) { const { avatar: _removed, ...rest } = state; return { state: rest, message: '已恢复默认头像。' } }
    if (!isAvatar(action.dataUrl)) return { state, message: '头像图片无效或过大，请换一张。' }
    return { state: { ...state, avatar: action.dataUrl }, message: '头像已更新。' }
  }
  if (action.type === 'ack-bonus') {
    if (!state.summonBonus?.pending) return { state, message: '' }
    return { state: { ...state, summonBonus: { at: state.summonBonus.at, cents: state.summonBonus.cents } }, message: '' }
  }
  if (action.type === 'set-name') {
    const name = action.name.trim().replace(/\s+/g, ' ')
    if (!name) { const { nickname: _removed, ...rest } = state; return { state: rest, message: '已恢复默认名称。' } }
    if ([...name].length < NICKNAME_MIN || [...name].length > NICKNAME_MAX) return { state, message: `用户名需要 ${NICKNAME_MIN}–${NICKNAME_MAX} 个字。` }
    if (/[<>\u0000-\u001f]/.test(name)) return { state, message: '用户名里有不能使用的字符。' }
    return { state: { ...state, nickname: name }, message: '用户名已更新。' }
  }
  if (action.type === 'invite') {
    const code = action.code.trim()
    if (!isUid(code)) return { state, message: '请输入有效的 7 位邀请码。' }
    if (code === state.inviteCode) return { state, message: '不能接受自己的邀请。' }
    if (state.inviter) return { state, message: '你已建立同行关系，无需重复接受。' }
    return { state: { ...state, inviter: code }, message: '已接受邀请，同行关系已建立。' }
  }
  if (action.type === 'summon') {
    if (action.action.type !== 'join') return { state, message: '当前操作不可用。' }
    if (isBanned(state, now) && state.needSupport) return { state, message: '暂时无法召唤和修炼，请联系客服恢复。' }
    if (isBanned(state, now)) return { state, message: `悟空罚你面壁中，${dateTime(state.bannedUntil!)} 前不能召唤，到时自动出关。` }
    if (LEVEL_BY_ID[action.action.stage].isOpen && state.usdt < costCents(action.action.stage)) return { state, message: 'USDT 余额不足以完成本轮修炼值的支付结算，暂不能召唤。' }
    const result = summon({ ...initialPreview(), balance: state.balance, entries: state.entries }, { ...action.action, now })
    if (result.state.entries === state.entries) return { state, message: result.message }
    const entry = result.state.entries.at(-1)!
    const next = record({ ...state, balance: result.state.balance, entries: result.state.entries }, 'summon_lock', -entry.paid, `参与${LEVEL_BY_ID[entry.stage].name}召唤：暂扣召唤蟠桃。开启后 ${CAST_WINDOW_MINUTES} 分钟内须点「确认召唤」，未确认视为放弃、不予退还；确认但未匹配成功全额退还，进洞府时扣除。`, now)
    return { state: next, message: result.message }
  }
  if (action.type === 'withdraw') {
    // 提现：正式版才开放。填 BSC 收款地址、输支付密码（界面上校验）后提交，由托管钱包转出。真正打款要后端处理，这里先扣余额、记一笔「提现申请」
    if (!Number.isSafeInteger(action.amountCents) || action.amountCents <= 0) return { state, message: '请输入有效的提现数量，最多两位小数。' }
    if (action.amountCents < WITHDRAW_MIN_CENTS) return { state, message: `最低提现 ${money(WITHDRAW_MIN_CENTS)} USDT。` }
    if (!isBscAddress(action.to ?? '')) return { state, message: '请填写正确的 BSC 收款地址（0x 开头的 42 位地址）。' }
    if (state.usdt < action.amountCents) return { state, message: 'USDT 余额不足，无法提现。' }
    // 手续费从提现数量里扣：提 100，余额扣 100，到账 98
    const arrive = action.amountCents - WITHDRAW_FEE_CENTS
    const id = `withdraw-${now}-${state.records.length}`
    const item: AccountRecord = { id, kind: 'withdraw', amountCents: -arrive, description: `提现 ${money(action.amountCents)} USDT（扣 ${money(WITHDRAW_FEE_CENTS)} 手续费，到账 ${money(arrive)}）到 BSC 地址 ${shortAddress(action.to)}，已提交，等待链上到账。`, createdAt: new Date(now).toISOString(), currency: 'usdt', status: 'processing', to: action.to }
    let next: ProductState = { ...state, usdt: state.usdt - action.amountCents }
    // 手续费单独记一笔（排在提现记录下面），两笔加起来就是提现数量
    if (WITHDRAW_FEE_CENTS) next = record(next, 'withdraw_fee', -WITHDRAW_FEE_CENTS, `提现 ${money(action.amountCents)} USDT 的手续费。`, now, 'usdt')
    next = { ...next, records: [item, ...next.records] }
    next = notify(next, `${id}-processing`, '提现申请已提交', `提现 ${money(action.amountCents)} USDT，到账 ${money(arrive)} USDT 到 ${shortAddress(action.to)}，正在处理，转出后会再通知你。`, now, ASSET_HREF, 'asset')
    return { state: next, message: `已提交提现 ${money(action.amountCents)} USDT，到账 ${money(arrive)} USDT。` }
  }
  if (action.type === 'withdraw-update') {
    const item = state.records.find(r => r.id === action.id && r.kind === 'withdraw')
    if (!item || item.status === 'done' || item.status === 'failed' || item.status === action.status) return { state, message: '' }
    const cents = -item.amountCents
    const replace = (patch: Partial<AccountRecord>) => state.records.map(r => r.id === item.id ? { ...r, ...patch } : r)
    if (action.status === 'sent') {
      const next = notify({ ...state, records: replace({ status: 'sent', txHash: action.txHash }) }, `${item.id}-sent`, '提现已转出', `${money(cents)} USDT 已从托管钱包转出${action.txHash ? `，交易哈希 ${shortAddress(action.txHash)}` : ''}，等待链上确认。`, now, ASSET_HREF, 'asset')
      return { state: next, message: '' }
    }
    if (action.status === 'done') {
      const next = notify({ ...state, records: replace({ status: 'done', txHash: action.txHash ?? item.txHash }) }, `${item.id}-done`, '提现已到账', `${money(cents)} USDT 已到账 ${item.to ? shortAddress(item.to) : '你的收款地址'}。`, now, ASSET_HREF, 'asset')
      return { state: next, message: '' }
    }
    // 失败：本金和手续费退回 USDT 余额
    const reason = action.reason?.trim() || '链上处理失败'
    let next: ProductState = { ...state, usdt: state.usdt + cents + WITHDRAW_FEE_CENTS, records: replace({ status: 'failed', reason }) }
    next = record(next, 'withdraw_refund', cents + WITHDRAW_FEE_CENTS, `提现失败退回 ${money(cents + WITHDRAW_FEE_CENTS)} USDT：${reason}。`, now, 'usdt')
    next = notify(next, `${item.id}-failed`, '提现失败，已退回', `${money(cents + WITHDRAW_FEE_CENTS)} USDT 提现未成功（${reason}），已全额退回你的 USDT 余额（含手续费）。`, now, ASSET_HREF, 'asset')
    return { state: next, message: '' }
  }
  if (action.type === 'hide-guide') return { state: state.guideHidden ? state : { ...state, guideHidden: 1 }, message: '' }
  if (action.type === 'buy-reward-claim') {
    // 领取部族购桃奖励：待领取一次全部进 USDT 余额，不收任何费用
    const amount = state.buyRewardUsdt ?? 0
    if (amount <= 0) return { state, message: '暂无可领取的部族购桃奖励。' }
    const next = record({ ...state, buyRewardUsdt: 0, usdt: state.usdt + amount }, 'buy_reward_claim', amount, `领取部族购桃奖励 ${money(amount)} USDT 到乾坤袋。`, now, 'usdt')
    return { state: next, message: `已领取部族购桃奖励 ${money(amount)} USDT 到乾坤袋。` }
  }
  if (action.type === 'demo-buy-reward') {
    // 演示：随机一位部族成员买蟠桃，沿他往上到你这里按差额算你的部分，记为待结算（18:00 结算）
    if (!state.members.length) return { state, message: '请先载入演示部族。' }
    const n = (state.pendingBuyRewards?.length ?? 0) + (state.buyRewards?.length ?? 0)
    const buyer = state.members[(n * 37) % state.members.length]
    const buyCents = (((n % 5) + 1) * 100) * 100
    const byUid = new Map(state.members.map(m => [m.uid, m]))
    // 从购买人的邀请人往上到你下面一级（演示里各级比例按此刻部族有效人数；真实结算按 18:00）
    const below: { uid: string; rate: number }[] = []
    for (let p = buyer.parent ? byUid.get(buyer.parent) : undefined, guard = 0; p && guard < 50; p = p.parent ? byUid.get(p.parent) : undefined, guard++) below.push({ uid: p.uid, rate: buyRewardRate(p.validTribeSize ?? Math.round((p.tribeSize ?? 0) * 0.8)) })
    const mine = buyRewardRate(state.members.filter(m => m.valid !== false).length)
    const id = `buy-${now}-${n}`
    if (!mine) return { state: { ...state, demoSettlements: [...state.demoSettlements, id] }, message: `示例成员买了 ${money(buyCents)} 蟠桃：你的部族有效人数目前不足 10 人，暂无部族购桃奖励（以 18:00 结算时的人数为准，演示数据）。` }
    // 先按现在的部族预估；18:00 按那一刻的部族有效人数和有效用户最终计算（差额为 0 的也先留着，下面有人失效时可能变成有）
    const reward = final(state, { id, sourceUserId: buyer.uid, buyCents, rate: mine, belowRate: 0, diffRate: 0, amountCents: 0, createdAt: new Date(now).toISOString(), settleAt: new Date(nextSettle(now)).toISOString(), below })
    return { state: { ...state, pendingBuyRewards: [reward, ...(state.pendingBuyRewards ?? [])] }, message: reward.amountCents ? `示例成员买了 ${money(buyCents)} 蟠桃，你预计得部族购桃奖励 ${money(reward.amountCents)} USDT（差额 ${reward.diffRate}%），18:00 按当时的部族有效人数和有效用户结算（演示数据）。` : `示例成员买了 ${money(buyCents)} 蟠桃：你下面已有比例不低于你（${mine}%）的有效用户，预计本笔你没有差额；18:00 按当时的部族有效人数和有效用户结算（演示数据）。` }
  }
  if (action.type === 'reward-claim') {
    // 领取团队奖励：同行和部族的待领取奖励一次全部领到乾坤袋，Gas 是领取金额的 2%，只用蟠桃付
    const amount = state.rewardUsdt ?? 0
    if (amount <= 0) return { state, message: '暂无可领取的奖励。' }
    const fee = rewardClaimFee(amount)
    if (state.balance < fee) return { state, message: `${PEACH_NAME}不足：领取需要 ${money(fee)} ${PEACH_NAME} Gas，你现在有 ${money(state.balance)}。` }
    let next: ProductState = { ...state, rewardUsdt: 0, usdt: state.usdt + amount, balance: state.balance - fee }
    const parts = teamRewardParts(state.records, amount)
    next = record(next, 'reward_claim', amount, `领取团队奖励 ${money(amount)} USDT（同行 ${money(parts.companion)} · 部族 ${money(parts.tribe)}）到乾坤袋。`, now, 'usdt')
    next = { ...next, records: [{ ...next.records[0], parts }, ...next.records.slice(1)] }
    if (fee) next = record(next, 'claim_fee', -fee, `领取团队奖励 ${money(amount)} USDT 的 Gas ${REWARD_CLAIM_FEE_PCT}%，扣 ${money(fee)} ${PEACH_NAME}。`, now)
    return { state: next, message: `已领取 ${money(amount)} USDT 到乾坤袋。` }
  }
  if (action.type === 'buy-peach') {
    // 1 蟠桃 = 1 USDT：用 USDT 余额购买蟠桃，到账后显示在「我的资产」
    if (!Number.isSafeInteger(action.amountCents) || action.amountCents <= 0) return { state, message: '请输入有效的购买数量，最多两位小数。' }
    if (action.amountCents % BUY_PEACH_STEP_CENTS !== 0) return { state, message: `购买数量必须是 ${BUY_PEACH_STEP_CENTS / 100} 的倍数。` }
    // 预热期默认：买的是真实蟠桃，花的是充值进来的真实 USDT
    if (state.usdt < action.amountCents) return { state, message: `${USDT_NAME} 余额不足，无法购买。` }
    let next: ProductState = { ...state, usdt: state.usdt - action.amountCents, balance: state.balance + action.amountCents }
    next = record(next, 'buy_pay', -action.amountCents, `购买 ${money(action.amountCents)} ${PEACH_NAME}，支付 ${money(action.amountCents)} ${USDT_NAME}。`, now, 'usdt')
    next = record(next, 'recharge', action.amountCents, `购买到账 ${money(action.amountCents)} ${PEACH_NAME}，已显示在「我的资产」。`, now)
    return { state: next, message: `已购买 ${money(action.amountCents)} ${PEACH_NAME}。` }
  }
  if (action.type === 'deposit-seen' || action.type === 'deposit') {
    if (!Number.isSafeInteger(action.amountCents) || action.amountCents <= 0 || !action.txHash) return { state, message: '请输入有效的数量，最多两位小数。' }
    const id = `deposit-${action.txHash}`
    const existing = state.records.find(r => r.id === id)
    // 同一笔链上转账只入账一次
    if (existing && existing.status !== 'confirming') return { state, message: '' }
    const at = new Date(now).toISOString()
    // 低于最低充值金额的不入账，但要告诉用户，免得以为钱丢了
    if (action.amountCents < DEPOSIT_MIN_CENTS) {
      const item: AccountRecord = { id, kind: 'deposit', amountCents: action.amountCents, description: `专属充值地址收到 ${money(action.amountCents)} USDT（BSC），低于最低充值 ${money(DEPOSIT_MIN_CENTS)} USDT，未入账。`, createdAt: at, currency: 'usdt', status: 'rejected', txHash: action.txHash, reason: `低于最低充值 ${money(DEPOSIT_MIN_CENTS)} USDT` }
      const next = notify({ ...state, records: [item, ...state.records.filter(r => r.id !== id)] }, `${id}-rejected`, '充值未入账', `收到 ${money(action.amountCents)} USDT，低于最低充值 ${money(DEPOSIT_MIN_CENTS)} USDT，未入账。如需处理请联系客服。`, now, ASSET_HREF, 'asset')
      return { state: next, message: `低于最低充值 ${money(DEPOSIT_MIN_CENTS)} USDT，不入账。` }
    }
    if (action.type === 'deposit-seen') {
      const confirmations = Math.max(0, Math.min(DEPOSIT_CONFIRMATIONS - 1, Math.floor(action.confirmations) || 0))
      if (existing) return { state: { ...state, records: state.records.map(r => r.id === id ? { ...r, confirmations: Math.max(r.confirmations ?? 0, confirmations) } : r) }, message: '' }
      const item: AccountRecord = { id, kind: 'deposit', amountCents: action.amountCents, description: `专属充值地址收到 ${money(action.amountCents)} USDT（BSC），区块确认中。`, createdAt: at, currency: 'usdt', status: 'confirming', txHash: action.txHash, confirmations }
      const next = notify({ ...state, records: [item, ...state.records] }, `${id}-seen`, '检测到一笔充值', `${money(action.amountCents)} USDT 正在区块确认（需 ${DEPOSIT_CONFIRMATIONS} 个确认，约 1 分钟），确认后自动入账。`, now, ASSET_HREF, 'asset')
      return { state: next, message: '' }
    }
    const key = ('usdt' as const)
    const have = state[key] ?? 0
    if (have + action.amountCents > 1e12) return { state, message: '超出余额上限。' }
    const item: AccountRecord = { id, kind: 'deposit', amountCents: action.amountCents, description: `专属充值地址收到 ${money(action.amountCents)} USDT（BSC），已入账。`, createdAt: existing?.createdAt ?? at, currency: 'usdt', status: 'credited', txHash: action.txHash, confirmations: DEPOSIT_CONFIRMATIONS }
    let next: ProductState = { ...state, [key]: have + action.amountCents, records: [item, ...state.records.filter(r => r.id !== id)] }
    next = notify(next, `${id}-credited`, '充值成功', `${money(action.amountCents)} USDT 已到账，可在「我的资产」查看。`, now, ASSET_HREF, 'asset')
    return { state: next, message: `充值到账 ${money(action.amountCents)} USDT。` }
  }
  if (action.type === 'transfer-to') {
    const label = CURRENCY_LABEL[action.currency]
    const key = balanceKey(action.currency)
    if (!label) return { state, message: '不支持的资产类型。' }
    if (action.currency === 'real_usdt') return { state, message: '不支持的资产类型。' }
    // 蟠桃和 USDT 都按对方的 7 位 UID 转
    const uid = action.to.trim()
    if (!isUid(uid)) return { state, message: '请输入对方的 7 位 UID。' }
    if (uid === state.inviteCode || uid === uidOf(state.playerId)) return { state, message: '不能转给自己。' }
    if (!Number.isSafeInteger(action.amountCents) || action.amountCents <= 0) return { state, message: '请输入有效的数量，最多两位小数。' }
    // 蟠桃：可以转给自己部族里的人，也可以往上转给整条线（邀请人、邀请人的邀请人……到顶）；数量必须是 10 的倍数（正式版由后端校验邀请关系）
    if (action.currency === 'real' || action.currency === 'peach') {
      if (action.amountCents % REAL_TRANSFER_STEP_CENTS !== 0) return { state, message: `转账数量必须是 ${REAL_TRANSFER_STEP_CENTS / 100} 的倍数。` }
      if (!state.members.some(m => uidOf(m.uid) === uid) && !uplineUids(state).includes(uid)) return { state, message: '该 UID 不在可转账范围内（仅限你的部族成员，或你的邀请人及其以上邀请人），请核对。' }
    }
    // USDT：同样只能转给部族成员或往上的邀请人；数量须为 10 的倍数；不收手续费
    if (action.currency === 'usdt') {
      if (!state.members.some(m => uidOf(m.uid) === uid) && !uplineUids(state).includes(uid)) return { state, message: '该 UID 不在可转账范围内（仅限你的部族成员，或你的邀请人及其以上邀请人），请核对。' }
      if (action.amountCents % REAL_TRANSFER_STEP_CENTS !== 0) return { state, message: `转账数量必须是 ${REAL_TRANSFER_STEP_CENTS / 100} 的倍数。` }
      const have = state.usdt ?? 0
      if (have < action.amountCents) return { state, message: 'USDT 余额不足。' }
      const next = record({ ...state, usdt: have - action.amountCents }, 'transfer_out', -action.amountCents, `转给 UID ${uid}：${money(action.amountCents)} USDT。`, now, 'usdt')
      return { state: next, message: `已向 UID ${uid} 转出 ${money(action.amountCents)} USDT。` }
    }
    const have = state[key] ?? 0
    if (have < action.amountCents) return { state, message: `${label} 余额不足。` }
    return { state: record({ ...state, [key]: have - action.amountCents }, 'transfer_out', -action.amountCents, `转给 UID ${uid}：${money(action.amountCents)} ${label}。`, now, action.currency), message: `已向 UID ${uid} 转出 ${money(action.amountCents)} ${label}。` }
  }
  if (action.type === 'transfer' || action.type === 'demo-receive') {
    const label = CURRENCY_LABEL[action.currency]
    const key = balanceKey(action.currency)
    if (!label) return { state, message: '不支持的资产类型。' }
    if (!Number.isSafeInteger(action.amountCents) || action.amountCents <= 0) return { state, message: '请输入有效的数量，最多两位小数。' }
    if (action.type === 'demo-receive') {
      const have = state[key] ?? 0
      if (have + action.amountCents > 1e12) return { state, message: '超出余额上限。' }
      // 真实蟠桃：演示「团队转入」。接上后端后由后台发放，这里只是让页面能看到有余额时的样子
      const text = action.currency === 'real' ? `团队转入 ${money(action.amountCents)} 蟠桃（演示数据）。` : `演示：个人地址收到 ${money(action.amountCents)} ${label}。`
      return { state: record({ ...state, [key]: have + action.amountCents }, 'transfer_in', action.amountCents, text, now, action.currency), message: action.currency === 'real' ? `演示：团队已转入 ${money(action.amountCents)} 蟠桃。` : `演示：已接收 ${money(action.amountCents)} ${label}。` }
    }
    if (action.currency === 'real' || action.currency === 'real_usdt') return { state, message: '不支持的资产类型。' }
    const address = action.address.trim()
    if (!isWalletAddress(address)) return { state, message: '请输入有效的接收地址（0x 开头，共 42 位）。' }
    if (address.toLowerCase() === walletAddress(state.playerId)) return { state, message: '不能转给自己的地址。' }
    const have = state[key] ?? 0
    if (have < action.amountCents) return { state, message: `${label}余额不足。` }
    return { state: record({ ...state, [key]: have - action.amountCents }, 'transfer_out', -action.amountCents, `转出 ${money(action.amountCents)} ${label} 至 ${address.slice(0, 8)}…${address.slice(-6)}（当前版本不产生真实转账）。`, now, action.currency), message: `已转出 ${money(action.amountCents)} ${label}。` }
  }
  // 未知或已下线的操作（例如旧版本的加速召唤）一律不处理
  if (action.type !== 'cultivate') return { state, message: '当前操作不可用。' }
  const operation = action.action
  if (operation.type === 'claim') {
    // 传承所得须承接人完成支付结算、传承人确认收款后完成
    const trade = state.trades.find(t => t.contractId === operation.id && t.role === 'receiver' && t.status !== 'overdue')
    if (!trade || trade.status !== 'awaiting_confirm') return { state, message: '需等承接人完成支付结算后，才能确认收款完成传承。' }
    return productTransition(state, { type: 'trade-confirm', id: trade.id }, now)
  }
  if (operation.type === 'answer') {
    // 回悟空一个字：只改它的脾气，不动蟠桃，也不记资产明细
    const input = { version: 2 as const, balance: state.balance, contracts: state.contracts, history: state.history }
    const result = cultivate(input, operation, now)
    return result.state === input ? { state, message: '' } : { state: { ...state, contracts: result.state.contracts }, message: '' }
  }
  // 违约第 2 次起召唤和修炼一起暂停（含召唤悟空分身）；暂停期间漏掉的天照样算漏修、收延期罚款
  if (operation.type === 'custody') {
    const input = { version: 2 as const, balance: state.balance, contracts: state.contracts, history: state.history }
    const target = state.contracts.find(c => c.id === operation.id)
    const offer = target ? custodyQuote(target, now) : undefined
    const result = cultivate(input, operation, now)
    if (result.state === input || !target || !offer) return { state, message: result.message }
    const next = { ...state, balance: result.state.balance, contracts: result.state.contracts }
    return { state: record(next, 'cycle', next.balance - state.balance, `${RULES[target.stage].name} · 悟空分身：余下 ${shownDays(target.stage, offer.days)} 天一次修完，消耗 ${money(offer.cost)} 蟠桃。传承结算时收这只悟空全部修炼增长的 ${AI_CUSTODY_FEE_PCT}% 作为 AI Agent 服务费。`, now), message: result.message }
  }
  if (operation.type === 'penalty') {
    // 延期罚款：漏修几天、完成就晚几天，完成后延期几天罚几天的修炼蟠桃；缴清才进入传承匹配
    const target = state.contracts.find(c => c.id === operation.id)
    const input = { version: 2 as const, balance: state.balance, contracts: state.contracts, history: state.history }
    const result = cultivate(input, operation, now)
    if (result.state === input || !target) return { state, message: result.message }
    const days = Math.round(operation.expected / Math.max(1, RULES[target.stage].daily))
    const next = { ...state, balance: result.state.balance, contracts: result.state.contracts }
    return { state: record(next, 'penalty', -operation.expected, `${RULES[target.stage].name} · 延期 ${days} 天完成修炼，缴纳延期罚款 ${money(operation.expected)} 蟠桃；缴清后进入传承匹配。`, now), message: result.message }
  }
  if (operation.type !== 'train') return { state, message: '当前操作不可用。' }
  const input = { version: 2 as const, balance: state.balance, contracts: state.contracts, history: state.history }
  const result = cultivate(input, operation, now)
  if (result.state === input) return { state, message: result.message }
  const next = { ...state, balance: result.state.balance, contracts: result.state.contracts, history: result.state.history }
  const selected = state.contracts.filter(c => operation.ids.includes(c.id))
  const estimate = quote(selected, now, false)
  const description = `${[...new Set(selected.map(c => RULES[c.stage].name))].join('、')} · ${estimate.items.length}只，今日修炼，消耗 ${money(estimate.total)} 蟠桃。`
  return { state: record(next, 'cycle', next.balance - state.balance, description, now), message: result.message }
}
/** 把旧文案里的「预约」换成现在的说法 */
export function dropReserve(text: string) {
  if (!text.includes('预约')) return text
  return text
    .replace(/可继续预约后续召唤/g, '可继续参与后续召唤')
    .replace(/预约时暂扣/g, '召唤时暂扣')
    .replace(/没有预约本轮召唤/g, '没有参与本轮召唤')
    .replace(/暂不能预约召唤/g, '暂不能召唤')
    .replace(/预约召唤/g, '召唤')
    .replace(/预约成功/g, '召唤已提交')
    .replace(/预约/g, '参与')
}
export function parseProduct(raw: string): ProductState {
  const data = JSON.parse(raw)
  // v5 存档没有交易记录：补上空列表后继续使用，原有悟空与余额保留
  if (data && data.version === 5) Object.assign(data, { version: 6, trades: [] })
  // 旧存档的邀请码是 WK 开头的 18 位：换成 7 位 UID（UID 就是邀请码）；旧格式的邀请人记录作废
  if (data && typeof data.playerId === 'string' && typeof data.inviteCode === 'string' && /^WK[A-F0-9]{16}$/.test(data.inviteCode)) data.inviteCode = uidOf(data.playerId)
  if (data && data.inviter !== undefined && !(typeof data.inviter === 'string' && isUid(data.inviter))) delete data.inviter
  if (!data || data.version !== 6 || !Number.isSafeInteger(data.usdt) || data.usdt < 0 || data.usdt > 1e12 || typeof data.playerId !== 'string' || !isUid(data.inviteCode) || !Number.isFinite(data.offset) || Math.abs(data.offset) > 36600 * 86400000 || !['success', 'refunded'].includes(data.demoOutcome)) throw new Error('V2存档格式无效')
  if (!Array.isArray(data.records) || !data.records.every((r: AccountRecord) => typeof r.id === 'string' && typeof r.kind === 'string' && Number.isSafeInteger(r.amountCents) && typeof r.description === 'string' && Number.isFinite(Date.parse(r.createdAt)))) throw new Error('账本格式无效')
  if (!isPreview({ version: 2, balance: data.balance, contracts: data.contracts, history: data.history })) throw new Error('生命周期格式无效')
  parsePreview(JSON.stringify({ version: 2, balance: data.balance, offset: data.offset, entries: data.entries }))
  if (!Array.isArray(data.members) || !data.members.every((m: DemoMember) => typeof m.uid === 'string' && Number.isInteger(m.generation) && m.generation > 0 && Number.isFinite(Date.parse(m.joinedAt)))) throw new Error('成员格式无效')
  if (!Array.isArray(data.rewards) || !data.rewards.every((r: RewardRecord) => typeof r.id === 'string' && ['companion', 'tribe'].includes(r.rewardType) && (r.voided === undefined || r.voided === true) && Number.isSafeInteger(r.amountCents) && r.amountCents > 0 && Number.isSafeInteger(r.sourceProfitCents) && Number.isFinite(r.rewardRate) && Number.isFinite(Date.parse(r.createdAt)))) throw new Error('奖励格式无效')
  if (data.pendingRewards !== undefined && !(Array.isArray(data.pendingRewards) && data.pendingRewards.every((r: RewardRecord) => typeof r.id === 'string' && ['companion', 'tribe'].includes(r.rewardType) && Number.isSafeInteger(r.amountCents) && r.amountCents > 0 && Number.isFinite(Date.parse(r.settleAt ?? r.createdAt))))) delete data.pendingRewards
  if (!Array.isArray(data.demoSettlements) || !data.demoSettlements.every((id: unknown) => typeof id === 'string')) throw new Error('结算格式无效')
  if (!Array.isArray(data.trades) || !data.trades.every(isTrade)) throw new Error('交易格式无效')
  // 旧存档里的真实蟠桃是早先测试功能留下的，不是真的：清零一次
  if (data.realCleared !== 1) { delete data.realPeach; data.realCleared = 1 }
  for (const key of ['realPeach', 'realUsdt']) if (data[key] !== undefined && !(Number.isSafeInteger(data[key]) && data[key] >= 0 && data[key] <= 1e12)) delete data[key]
  if (data.bannedUntil !== undefined && !Number.isFinite(data.bannedUntil)) delete data.bannedUntil
  const okBuy = (r: BuyRewardRecord) => !!r && typeof r.id === 'string' && typeof r.sourceUserId === 'string' && Number.isSafeInteger(r.amountCents) && r.amountCents >= 0 && Number.isSafeInteger(r.buyCents) && typeof r.createdAt === 'string' && Number.isFinite(Date.parse(r.createdAt))
  if (data.pendingBuyRewards !== undefined && !(Array.isArray(data.pendingBuyRewards) && data.pendingBuyRewards.every(okBuy))) delete data.pendingBuyRewards
  if (data.buyRewards !== undefined && !(Array.isArray(data.buyRewards) && data.buyRewards.every(okBuy))) delete data.buyRewards
  if (data.buyRewardUsdt !== undefined && !(Number.isSafeInteger(data.buyRewardUsdt) && data.buyRewardUsdt >= 0 && data.buyRewardUsdt <= 1e12)) delete data.buyRewardUsdt
  if (data.rewardUsdt !== undefined && !(Number.isSafeInteger(data.rewardUsdt) && data.rewardUsdt >= 0 && data.rewardUsdt <= 1e12)) delete data.rewardUsdt
  if (data.guideHidden !== undefined && data.guideHidden !== 1) delete data.guideHidden
  // 逾期和未确认分开计数；中间有一版合成过一个次数（strikes），无法拆回，丢弃
  delete data.strikes
  if (data.overdueCount !== undefined && !(Number.isSafeInteger(data.overdueCount) && data.overdueCount >= 0)) delete data.overdueCount
  if (data.missedCount !== undefined && !(Number.isSafeInteger(data.missedCount) && data.missedCount >= 0)) delete data.missedCount
  delete data.untrainedSeen
  if (data.needSupport !== undefined && !['overdue', 'missed'].includes(data.needSupport)) delete data.needSupport
  if (data.summonedCents !== undefined && !(Number.isSafeInteger(data.summonedCents) && data.summonedCents >= 0)) delete data.summonedCents
  if (data.summonBonus !== undefined && !(data.summonBonus && Number.isFinite(data.summonBonus.at) && Number.isSafeInteger(data.summonBonus.cents))) delete data.summonBonus
  if (data.nickname !== undefined && !(typeof data.nickname === 'string' && [...data.nickname].length >= NICKNAME_MIN && [...data.nickname].length <= NICKNAME_MAX)) delete data.nickname
  if (data.avatar !== undefined && !isAvatar(data.avatar)) delete data.avatar
  if (data.inviterAddress !== undefined && !(typeof data.inviterAddress === 'string' && isAddress(data.inviterAddress))) delete data.inviterAddress
  if (data.uplines !== undefined && !(Array.isArray(data.uplines) && data.uplines.length <= 200 && data.uplines.every((u: unknown) => typeof u === 'string' && isUid(u)))) delete data.uplines
  // 旧存档没有站内通知
  if (!Array.isArray(data.notifications) || !data.notifications.every((n: Notice) => n && typeof n.id === 'string' && typeof n.title === 'string' && typeof n.body === 'string' && Number.isFinite(n.at) && typeof n.href === 'string')) data.notifications = []
  // 旧版本存下的通知和记录里还有「预约」字样（现在召唤一步到位，不再预约），读出来时一并换掉
  for (const n of data.notifications as Notice[]) { n.title = dropReserve(n.title); n.body = dropReserve(n.body) }
  for (const r of data.records as AccountRecord[]) r.description = dropReserve(r.description)
  return data
}
