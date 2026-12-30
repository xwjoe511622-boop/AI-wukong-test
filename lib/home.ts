import { LEVELS, LEVEL_BY_ID, PAYMENT_WINDOW_HOURS, PAYMENT_MINUTES, type Stage } from './game-data'
import { beijingDate, castEnd, matchAt, matchStage, roundFor, CAST_WINDOW_MINUTES, type Entry } from './summon-preview'
import { due, endsAt, penaltyCents, phase, RULES, dayIndex, type Contract } from './cultivation-preview'
import { liveTradeFor, nextMatchAfter, type Trade } from './trade'
import { RESULT_LABEL, summonRecords } from './summon-records'

/** 我在某一轮里的情况 */
export type MyRound = 'none' | 'reserved' | 'success' | 'refunded' | 'forfeited' | 'missed'
const mine = (entries: Entry[], key: string): MyRound => {
  const entry = entries.find(e => e.key === key)
  return !entry ? 'none' : entry.status === 'waiting' ? 'reserved' : entry.status
}

/**
 * 首页「当前召唤」：此刻轮到哪个仙境。
 * - live：正在召唤周期内（例如 11:00–12:00 是石灵），系统已自动匹配
 * - upcoming：今天下一个要开始的仙境（例如 11:00 之前是石灵）
 * - closed：今日七个周期全部结束，等今晚 19:00 开放明日的召唤
 * nextBookable：现在还能点召唤、且我没参与的最近一个仙境
 */
export type CurrentSummon =
  | { kind: 'live' | 'upcoming'; stage: Stage; until: number; mine: MyRound; canReserve: boolean; nextBookable: Stage | null }
  | { kind: 'closed'; until: number; nextBookable: Stage | null }

export function currentSummon(entries: Entry[], now: number): CurrentSummon {
  const rounds = LEVELS.filter(l => l.isOpen).map(level => ({ level, round: roundFor(level.id, now) }))
  const bookable = (except?: Stage) => rounds.filter(({ level, round }) => level.id !== except && round.open && !entries.some(e => e.key === round.key)).sort((a, b) => a.round.cutoff - b.round.cutoff)[0]?.level.id ?? null
  const live = rounds.find(({ round }) => round.matching)
  if (live) return { kind: 'live', stage: live.level.id, until: live.round.windowEnd, mine: mine(entries, live.round.key), canReserve: false, nextBookable: bookable(live.level.id) }
  const upcoming = rounds.filter(({ round }) => now < round.deadline).sort((a, b) => a.round.deadline - b.round.deadline)[0]
  if (upcoming) return { kind: 'upcoming', stage: upcoming.level.id, until: upcoming.round.deadline, mine: mine(entries, upcoming.round.key), canReserve: upcoming.round.open, nextBookable: bookable(upcoming.level.id) }
  return { kind: 'closed', until: rounds[0]?.round.nextOpen ?? now, nextBookable: null }
}

/** 悟空世界列表里每个仙境此刻的状态，用于高亮；顺序不变 */
export type RealmStatus = 'live' | 'live-reserved' | 'reserved' | 'open' | 'cutoff' | 'ended'
export function realmStatus(stage: Stage, entries: Entry[], now: number): RealmStatus {
  const round = roundFor(stage, now)
  if (round.ended) return 'ended'
  const reserved = mine(entries, round.key) === 'reserved'
  if (round.matching) return reserved ? 'live-reserved' : 'live'
  if (reserved) return 'reserved'
  return round.open ? 'open' : 'cutoff'
}
export const REALM_STATUS_LABEL: Record<RealmStatus, string> = { live: '匹配中', 'live-reserved': '匹配中', reserved: '已召唤 · 等待匹配', open: '可召唤', cutoff: '召唤已截止', ended: '今日已结束 · 19:00 开放明日' }

// ───────── 首页：今日待办 ─────────
/**
 * 一只悟空的一生里，玩家要亲手做的事只有四种，首页固定显示这四行，顺序不变：
 * 召唤 → 支付结算 → 修炼 → 收款。
 * 召唤只点一次，到点系统自动匹配；修炼要每天自己点，没点的那天悟空停在原进度、晚一天完成；完成后按延期天数缴罚款才进入传承。
 * 每行四种状态：todo 待处理（可以现在做）、wait 等待中（等时间或等对方）、done 今日已完成、none 今日无。
 */import { invalidReasons, nextSettle, type InvalidReason } from './valid-user'

export type DailyKind = 'notice' | 'valid' | 'claim' | 'summon' | 'pay' | 'train' | 'receive'
export type DailyStatus = 'todo' | 'wait' | 'done' | 'none'
export type DailyTodo = {
  kind: DailyKind; label: string; status: DailyStatus; title: string; sub: string
  /** 倒计时终点 */
  until?: number
  amountCents?: number
  href: string; cta?: string
  /** 正在匹配或即将开始匹配：这一行要有紧张感 */
  live?: boolean
  /** 余额不足等需要提醒的情况 */
  warn?: boolean
  /** 由一条通知生成的提醒（打款逾期、召唤未确认）：点开后把这条通知标为已读，这一行就消失 */
  noticeId?: string
}
type DailyState = { entries: Entry[]; trades: Trade[]; contracts: Contract[]; balance: number; usdt: number; bannedUntil?: number; buyRewardUsdt?: number; members?: unknown[]; pendingRewards?: unknown[]; notifications?: { id: string; title: string; href: string; at: number; read?: boolean }[] }
/** 首页提醒点进去：直接打开最早到期的那一笔交易的详情 */
const tradeHref = (list: Trade[]) => list.length ? `/me/trades/${encodeURIComponent([...list].sort((a, b) => a.deadline - b.deadline)[0].id)}` : '/me/trades'
const names = (stages: Stage[]) => [...new Set(stages)].map(s => LEVEL_BY_ID[s].name).join('、')

/**
 * 不是有效用户时，下一次 18:00 结算前还能靠哪一轮召唤恢复有效：
 * 已报名、还在确认时间里的那一轮（去点确认召唤），或者还没截止、能在 18:00 前开启的那一轮（去报名）。
 * 都没有就返回 null（今天已经来不及了）。
 */
/** 无效原因：首页和团队奖励处共用的说法（原因 + 怎么恢复 + 去哪做） */
export const INVALID_REASON: Record<InvalidReason, { title: string; sub: string; cta: string }> = {
  untrained: { title: '有悟空漏修了', sub: '修炼一次即恢复有效用户', cta: '去修炼' },
  missed: { title: '最近一轮召唤未确认', sub: '下一轮确认召唤即恢复有效用户', cta: '去召唤' },
  overdue: { title: '有一笔付款已逾期', sub: '需成功付款一笔才能恢复有效用户', cta: '去召唤' },
  none: { title: '本周期还没参与召唤', sub: '参与召唤并确认，即成为有效用户', cta: '去召唤' },
}
/** 无效原因对应去哪：修炼去洞府；召唤去下一轮能参加的境界 */
export function reasonHref(reason: InvalidReason, state: Pick<DailyState, 'entries'>, now: number) {
  if (reason === 'untrained') return '/house'
  const chance = validChance(state, now)
  return chance ? `/world?stage=${chance.stage}` : '/world'
}

export function validChance(state: Pick<DailyState, 'entries'>, now: number): { stage: Stage; settleAt: number; day: '今天' | '明天' } | null {
  const settleAt = nextSettle(now)
  const castable = state.entries.find(e => e.status === 'waiting' && !e.summonedAt && matchStage(e, now) === 'cast')
  const dayOf = (date: string) => date === beijingDate(now) ? '今天' as const : '明天' as const
  if (castable) return { stage: castable.stage, settleAt, day: dayOf(castable.date) }
  const next = LEVELS.filter(l => l.isOpen).map(level => ({ level, round: roundFor(level.id, now) }))
    .filter(({ round }) => round.open && round.deadline < settleAt && !state.entries.some(e => e.key === round.key))
    .sort((a, b) => a.round.cutoff - b.round.cutoff)[0]
  return next ? { stage: next.level.id, settleAt, day: dayOf(next.round.date) } : null
}

export function dailyTodos(state: DailyState, now: number): DailyTodo[] {
  const today = beijingDate(now)
  const rounds = LEVELS.filter(l => l.isOpen).map(level => ({ level, round: roundFor(level.id, now) }))
  // 今晚 19:00 之后看的是明天那一轮：今天的和明天的都算「我参与的」
  const dates = new Set([today, ...rounds.map(r => r.round.date)])
  const mine = state.entries.filter(e => dates.has(e.date))
  const day = (date: string) => date !== today ? '明日 ' : ''
  const waiting = mine.filter(e => e.status === 'waiting').sort((a, b) => a.deadline - b.deadline)
  const settled = mine.filter(e => e.status !== 'waiting')
  const bookable = rounds.filter(({ round }) => round.open && !state.entries.some(e => e.key === round.key)).sort((a, b) => a.round.cutoff - b.round.cutoff)

  // 1. 召唤：截止前点一次，到点系统自动匹配。每个仙境的结果和「召唤记录」用同一份数据：失败就写召唤失败
  const results = summonRecords({ entries: mine, trades: state.trades }, now).reverse()
  const resultOf = (key: string) => { const r = results.find(x => x.key === key)!; return RESULT_LABEL[r.result] }
  const settledText = settled.map(e => `${LEVEL_BY_ID[e.stage].name} ${resultOf(e.key)}`).join(' · ')
  const lost = settled.filter(e => e.status === 'refunded')
  let summon: DailyTodo
  const stage0 = waiting.length ? matchStage(waiting[0], now) : null
  if (stage0) summon = { kind: 'summon', label: '召唤', status: stage0 === 'cast' ? 'todo' : 'wait', live: true, title: stage0 === 'cast' ? `${LEVEL_BY_ID[waiting[0].stage].name} · 召唤已开启` : stage0 === 'matching' ? `${LEVEL_BY_ID[waiting[0].stage].name} · 正在寻找传承人` : `${LEVEL_BY_ID[waiting[0].stage].name} · 即将开启`, sub: `${settled.length ? `${settledText} · ` : ''}${stage0 === 'cast' ? `${CAST_WINDOW_MINUTES} 分钟内点「确认召唤」，未确认将视为放弃，所投入的蟠桃不予退还` : stage0 === 'matching' ? '已召唤，结果公布后会通知你' : `开启后 ${CAST_WINDOW_MINUTES} 分钟内须点「确认召唤」`}`, until: stage0 === 'soon' ? matchAt(waiting[0]) : castEnd(waiting[0]), cta: stage0 === 'cast' ? '确认召唤' : undefined, href: `/world?stage=${waiting[0].stage}#summon-action` }
  else if (bookable.length && !mine.length) summon = { kind: 'summon', label: '召唤', status: 'todo', title: `可召唤 · ${bookable[0].level.name}`, sub: `${day(bookable[0].round.date)}${bookable[0].level.summonStartTime} 开启${bookable.length > 1 ? ` · 另有 ${bookable.length - 1} 个仙境可召唤` : ''}`, until: bookable[0].round.cutoff, href: `/world?stage=${bookable[0].level.id}#summon-action`, cta: '去召唤' }
  else if (waiting.length) summon = { kind: 'summon', label: '召唤', status: 'wait', title: settled.length ? `${settledText} · ${day(waiting[0].date)}${LEVEL_BY_ID[waiting[0].stage].name} 等待匹配` : `${LEVEL_BY_ID[waiting[0].stage].name} · 等待匹配`, sub: `${day(waiting[0].date)}${LEVEL_BY_ID[waiting[0].stage].summonStartTime} 开启${waiting.length > 1 ? ` · 共 ${waiting.length} 个在等` : ''}${lost.length ? ' · 失败的蟠桃已退还' : ''}${bookable.length ? ` · 还可召唤 ${bookable.length} 个` : ''}`, until: matchAt(waiting[0]), href: `/world?stage=${waiting[0].stage}#summon-action` }
  else if (settled.length) summon = { kind: 'summon', label: '召唤', status: 'done', title: settled.length === 1 ? `${LEVEL_BY_ID[settled[0].stage].name} · ${resultOf(settled[0].key)}` : settledText, sub: `${bookable.length ? `还可召唤 ${bookable.length} 个仙境` : '今日召唤已完成'}${lost.length ? ' · 失败的召唤蟠桃已退还' : ''}`, until: bookable[0]?.round.cutoff, href: bookable.length ? '/world' : '/me/summons' }
  else summon = { kind: 'summon', label: '召唤', status: 'none', title: '今日召唤已全部截止', sub: '今晚 19:00 起可召唤明日的悟空', until: rounds[0]?.round.nextOpen, href: '/world' }

  // 2. 支付结算（我是承接人）
  const toPay = state.trades.filter(t => t.role === 'payer' && t.status === 'awaiting_payment').sort((a, b) => a.deadline - b.deadline)
  const paid = state.trades.filter(t => t.role === 'payer' && t.status === 'awaiting_confirm')
  let pay: DailyTodo
  if (toPay.length) { const short = state.usdt < toPay[0].amountCents; pay = { kind: 'pay', label: '支付结算', status: 'todo', title: `${LEVEL_BY_ID[toPay[0].stage].name} · 待我支付${toPay.length > 1 ? `（共 ${toPay.length} 笔）` : ''}`, sub: short ? 'USDT 余额不足，请先充值' : `逾期 ${PAYMENT_MINUTES} 分钟未支付，暂扣的蟠桃全部转给传承人`, until: toPay[0].deadline, amountCents: toPay[0].amountCents, href: tradeHref(toPay), cta: '去支付', warn: short } }
  else if (paid.length) pay = { kind: 'pay', label: '支付结算', status: 'wait', title: `已支付 · 等待传承人确认${paid.length > 1 ? `（${paid.length} 笔）` : ''}`, sub: `确认到账后，${names(paid.map(t => t.stage))}进入洞府`, href: tradeHref(paid) }
  else pay = { kind: 'pay', label: '支付结算', status: 'none', title: '无待支付', sub: '召唤成功后，在这里完成支付结算', href: '/me/trades' }

  // 3. 修炼：每天自己点，没点的那天悟空停在原进度、晚一天完成；修完有延期的，先缴罚款
  const training = state.contracts.filter(c => phase(c, now) === '修炼中')
  const fines = state.contracts.filter(c => phase(c, now) === '待缴罚款')
  const dues = training.filter(c => due(c, now) > 0)
  let train: DailyTodo
  if (fines.length) {
    const cost = fines.reduce((sum, c) => sum + penaltyCents(c, now), 0)
    train = { kind: 'train', label: '修炼', status: 'todo', warn: true, title: `${names(fines.map(c => c.stage))} · 待缴延期罚款`, sub: `修炼已完成，延期罚款 ${(cost / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 蟠桃，缴清后进入传承匹配`, href: `/house/room/${fines[0].stage}`, cta: '去缴纳' }
  } else if (dues.length) {
    const cost = dues.reduce((sum, c) => sum + RULES[c.stage].daily, 0)
    const short = state.balance < Math.min(...dues.map(c => RULES[c.stage].daily))
    // 这一次修炼的时段什么时候过去：过了就晚一天完成
    const until = Math.min(...dues.map(c => Math.min(endsAt(c, now), c.started + (dayIndex(c, now) + 1) * 86_400_000)))
    train = { kind: 'train', label: '修炼', status: 'todo', title: `${dues.length} 只悟空待修炼`, sub: short ? '蟠桃不足，请先购买蟠桃' : `${names(dues.map(c => c.stage))} · 需 ${(cost / 100).toLocaleString('zh-CN')} 蟠桃 · 今天不修晚一天完成`, until, href: dues.length === 1 ? `/house/room/${dues[0].stage}` : '/house', cta: '去修炼', warn: short }
  } else if (training.length) train = { kind: 'train', label: '修炼', status: 'done', title: '今日修炼已完成', sub: `${names(training.map(c => c.stage))} 修炼中`, href: '/house' }
  else train = { kind: 'train', label: '修炼', status: 'none', title: '洞府里没有修炼中的悟空', sub: '悟空进洞府后，每天在这里提醒你修炼', href: '/house' }

  // 4. 收款（传承，我是传承人）
  const toConfirm = state.trades.filter(t => t.role === 'receiver' && t.status === 'awaiting_confirm')
  const matched = state.trades.filter(t => t.role === 'receiver' && t.status === 'awaiting_payment').sort((a, b) => a.deadline - b.deadline)
  const unmatched = state.contracts.filter(c => phase(c, now) === '传承中' && !liveTradeFor(state.trades, c.id))
  let receive: DailyTodo
  if (toConfirm.length) receive = { kind: 'receive', label: '收款', status: 'todo', title: `${LEVEL_BY_ID[toConfirm[0].stage].name} · 确认收款${toConfirm.length > 1 ? `（共 ${toConfirm.length} 笔）` : ''}`, sub: '承接人已支付，核实到账后确认', amountCents: toConfirm[0].amountCents, href: tradeHref(toConfirm), cta: '去确认' }
  else if (matched.length) receive = { kind: 'receive', label: '收款', status: 'wait', title: `${LEVEL_BY_ID[matched[0].stage].name} · 等待承接人支付`, sub: '传承已匹配到承接人', until: matched[0].deadline, amountCents: matched[0].amountCents, href: tradeHref(matched) }
  else if (unmatched.length) receive = { kind: 'receive', label: '收款', status: 'wait', title: `${names(unmatched.map(c => c.stage))} · 待召唤`, sub: '等待下一轮召唤匹配承接人', until: Math.min(...unmatched.map(c => nextMatchAfter(c.stage, Math.max(endsAt(c, now), now)))), href: '/me/trades' }
  else receive = { kind: 'receive', label: '收款', status: 'none', title: '无待收款', sub: '悟空传承时，在这里确认收款', href: '/me/trades' }

  // 不是有效用户：不管什么原因，排在最前面逐条写明原因和怎么恢复（暂停期间由暂停提示说明，这里不重复）
  const banned = (state.bannedUntil ?? 0) > now
  const valid: DailyTodo[] = banned ? [] : invalidReasons(state.entries, state.contracts, now, state.trades)
    .map(reason => ({ kind: 'valid', label: '你还不是有效用户', status: 'todo', warn: true, title: INVALID_REASON[reason].title, sub: INVALID_REASON[reason].sub, href: reasonHref(reason, state, now), cta: INVALID_REASON[reason].cta }))
  // 打款逾期、召唤未确认：登录后在首页最上面提醒一次，点开看过就不再显示（最多两条，新的在前）
  const notices: DailyTodo[] = (state.notifications ?? [])
    .filter(n => !n.read && (n.id.startsWith('overdue-') || n.id.startsWith('missed-')))
    .sort((a, b) => b.at - a.at).slice(0, 2)
    .map(n => ({ kind: 'notice', label: '提醒', status: 'todo', title: n.title, sub: n.id.startsWith('overdue-') ? '暂扣的蟠桃已转给传承人' : '蟠桃被悟空当路费带走啦', href: n.href, cta: '查看', noticeId: n.id }))
  // 部族购桃奖励有可领的：提醒去领（免手续费）。团队奖励领取要扣 Gas，不在首页催
  const claim: DailyTodo[] = (state.buyRewardUsdt ?? 0) > 0 ? [{ kind: 'claim', label: '奖励', status: 'todo', title: '部族购桃奖励待领取', sub: '免手续费', amountCents: state.buyRewardUsdt, href: '/me/rewards', cta: '去领取' }] : []
  return [...notices, ...valid, ...claim, summon, pay, train, receive]
}
