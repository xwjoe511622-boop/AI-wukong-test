import { LEVELS, AI_CUSTODY_FEE_PCT, GAS_FEE_PCT, type Stage } from './game-data'

export const DAY = 86_400_000
export const RULES = Object.fromEntries(LEVELS.map(level => [level.id, {
  ...level, days: level.runDays, gain: level.gainPct,
  // 每次修炼实际扣的蟠桃（分）。体验版把正式周期压成 1 次修炼，这一次扣满全周期，所以总消耗与正式版相同
  daily: Math.round(level.perCycleCost * level.cycleDays / level.runDays * 100),
  // 一次修炼相当于正式版的几天：显示进度、次数时按正式版换算
  dayFactor: level.cycleDays / level.runDays,
}])) as Record<Stage, (typeof LEVELS)[number] & { days: number; gain: number; daily: number; dayFactor: number }>
/** 把实际修炼次数换算成正式版的天数，用于显示 */
export const shownDays = (stage: Stage, count: number) => Math.round(count * RULES[stage].dayFactor)
/** 洞府首页七间修炼室入口封面（静态图），素材路径来自各阶段 roomCover，便于后续逐个替换 */
export const ROOMS = Object.fromEntries(LEVELS.map(level => [level.id, { room: `${level.name}修炼室`, cover: level.roomCover }])) as Record<Stage, { room: string; cover: string }>
/** 一只悟空的生命周期记录。契约功能已取消；contractedAt 仅为兼容旧存档保留，不再参与任何判断。 */
/* principal 为修炼值（USDT 分），不占用蟠桃余额；蟠桃仅用于召唤与每日修炼。 */
/* completed = 实际点过修炼的次数；trainedDays = 点过的是第几个修炼时段（从召唤那刻起每 24 小时一个，从 0 起）。
   漏修不扣收益：悟空停在原来的进度，修满规定的天数才算完成，所以漏几天就晚几天完成；
   完成后按延期的天数缴罚款（每延期一天罚一天的修炼蟠桃），缴清才进入传承匹配。penaltyPaidAt = 缴清罚款的时刻。 */
export type Contract = { id: string; stage: Stage; principal: number; started: number; completed: number; trainedDays?: number[]; /** 悟空问的话，召唤者回了哪个字：键是第几天（从 0 起），0 = 第一个字，1 = 第二个字 */ answers?: Record<string, 0 | 1>; /** AI 托管修炼：AI 分身替我修的是哪几天（从 0 起，都已算进 trainedDays 和 completed）；没托管过则没有 */ custodyDays?: number[]; contractedAt?: number; trainingCompletedAt?: number; /** 缴清延期罚款的时刻和金额（蟠桃分） */ penaltyPaidAt?: number; penaltyCents?: number; /** 违约暂停修炼的时间段：这段时间不能修炼，漏掉的天只延期、不收延期罚款 */ pauses?: { from: number; to: number }[]; /** 确认收款时实际扣的 Gas 费：蟠桃部分和蟠桃不够时从 USDT 扣的部分（分） */ gasPaid?: { peach: number; usdt: number }; finishedAt?: number }
export type HistoryEntry = Contract & { claimedAt: number }
export type PreviewState = { version: 2; balance: number; contracts: Contract[]; history: HistoryEntry[] }
export type Phase = '修炼中' | '待完成修炼' | '修炼圆满' | '等待传承' | '待缴罚款' | '传承中' | '传承完成'
export const PHASES: Phase[] = ['修炼中', '待完成修炼', '修炼圆满', '等待传承', '待缴罚款', '传承中', '传承完成']
export const money = (cents: number) => (cents / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const dateTime = (time: number) => new Date(time).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
const CN_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
const cnNumber = (n: number) => n <= 10 ? CN_DIGITS[n] : n < 20 ? `十${CN_DIGITS[n - 10]}` : `${CN_DIGITS[Math.floor(n / 10)]}十${n % 10 ? CN_DIGITS[n % 10] : ''}`
/** 召唤日期的中文写法，例如「九月十六」，用于区分同类型的多只悟空 */
export const contractDay = (time: number) => {
  const d = new Date(time + 8 * 3600000)
  return `${cnNumber(d.getUTCMonth() + 1)}月${cnNumber(d.getUTCDate())}`
}
/** 现在是召唤后的第几个修炼时段（从 0 起，不封顶：漏修的话会超过规定天数） */
export const slotAt = (c: Contract, now: number) => Math.max(0, Math.floor((now - c.started) / DAY))
const sortedTrained = (c: Contract) => [...trainedDays(c)].sort((a, b) => a - b)
/**
 * 修炼完成的时刻。修满规定天数：最后一次修炼那个时段结束；还没修满：假设从现在起每天都修，预计哪天结束。
 * 漏修一天，完成就晚一天（收益不扣）。
 */
export function endsAt(c: Contract, now: number = Date.now()) {
  const need = RULES[c.stage].days, t = sortedTrained(c)
  if (t.length >= need) return c.started + (t[need - 1] + 1) * DAY
  const cur = slotAt(c, now)
  const first = t.includes(cur) ? cur + 1 : cur
  return c.started + (first + need - t.length) * DAY
}
/** 已经延期了几个修炼时段（漏修几次）：完成的话是最终延期，没完成的话是到现在为止漏掉的 */
export function delaySlots(c: Contract, now: number = Date.now()) {
  const need = RULES[c.stage].days, t = sortedTrained(c)
  if (t.length >= need) return t[need - 1] + 1 - need
  const cur = slotAt(c, now)
  return Math.max(0, cur - t.filter(i => i < cur).length)
}
/** 这个修炼时段有没有碰上违约暂停（只要有重叠就算，暂停期间漏修不收罚款） */
export const pausedSlot = (c: Contract, slot: number) => (c.pauses ?? []).some(p => Number.isFinite(p.from) && Number.isFinite(p.to) && p.from < c.started + (slot + 1) * DAY && p.to > c.started + slot * DAY)
/** 现在是不是在违约暂停里（不能修炼） */
export const pausedNow = (c: Contract, now: number) => (c.pauses ?? []).some(p => now >= p.from && now < p.to)
/** 延期里因违约暂停漏掉、不收罚款的天数 */
export function waivedSlots(c: Contract, now: number = Date.now()) {
  const need = RULES[c.stage].days, t = new Set(trainedDays(c)), sorted = sortedTrained(c)
  const last = sorted.length >= need ? sorted[need - 1] : slotAt(c, now) - 1
  let n = 0
  for (let i = 0; i <= last; i++) if (!t.has(i) && pausedSlot(c, i)) n++
  return Math.min(n, delaySlots(c, now))
}
/** 延期罚款（蟠桃分）：延期几天罚几天的修炼蟠桃，违约暂停期间漏掉的天不罚。修炼完成后缴清才进入传承匹配 */
export const penaltyCents = (c: Contract, now: number = Date.now()) => (delaySlots(c, now) - waivedSlots(c, now)) * RULES[c.stage].daily
/** 按正式周期显示：现在是修炼的第几天（1 起），以及 0–1 的进度 */
export function progress(c: Contract, now: number) {
  const rule = RULES[c.stage], total = rule.cycleDays
  const done = now >= endsAt(c, now)
  if (done) return { ratio: 1, total, day: total, done }
  // 只有修了的时段才往前走：漏修就停在原来的进度
  const cur = slotAt(c, now), t = trainedDays(c)
  const before = Math.min(rule.days, t.filter(i => i < cur).length)
  const frac = t.includes(cur) ? Math.min(1, Math.max(0, (now - c.started) / DAY - cur)) : 0
  const ratio = Math.min(1, (before + frac) / rule.days)
  return { ratio, total, day: Math.min(total, Math.floor(ratio * total) + 1), done }
}
/** 现在是第几次修炼的时段（从 0 起）；一次修炼对应正式版的一天，体验版整个周期只有一次 */
export const dayIndex = (c: Contract, now: number) => slotAt(c, now)
/** 点过修炼的时段；旧记录没有逐天明细时，按从头连续点过处理 */
export const trainedDays = (c: Contract) => c.trainedDays ?? Array.from({ length: c.completed }, (_, i) => i)
/** 这一时段是否已经点过修炼 */
export const trainedNow = (c: Contract, now: number) => trainedDays(c).includes(dayIndex(c, now))
/** 已连续修炼几次：今天还没点不算断，昨天漏了就归零 */
export function streak(c: Contract, now: number) {
  const trained = new Set(trainedDays(c))
  const done = now >= endsAt(c, now)
  let i = done ? Math.max(...trained, 0) : dayIndex(c, now)
  if (!trained.has(i) && !done) i -= 1
  let count = 0
  while (i >= 0 && trained.has(i)) { count += 1; i -= 1 }
  return count
}
/** 修炼手记：每过一天多一行；漏掉修炼的那天如实记下 */
const JOURNAL = ['吐纳灵气，根基初成', '静坐观心，杂念渐消', '引气入体，筋骨微鸣', '灵光内敛，气息绵长', '踏云而行，身轻如叶', '夜观星斗，心有所悟', '运转周天，灵气充盈', '破障一重，目中有光', '听风辨势，耳聪目明', '凝神聚气，金光隐现', '行走山川，与万物同息', '闭关三刻，气海翻涌', '心猿归位，意马收缰', '淬炼筋骨，力贯双臂', '明心见性，尘念不生', '吞吐日月，光华护体', '一念通达，万法随心', '御气凌空，俯瞰云海', '道心稳固，不动如山', '功行将满，只待圆满']
/** 到现在为止的修炼手记，最新的在前。missed = 这一天没有修炼 */
export function journal(c: Contract, now: number) {
  const factor = RULES[c.stage].dayFactor
  const end = endsAt(c, now), done = now >= end
  const trained = new Set(trainedDays(c))
  const current = slotAt(c, now)
  // 按召唤后的修炼时段一天天列；漏修的那天记「未修炼 · 延期一天」，完成就晚一天
  const last = done ? Math.round((end - c.started) / DAY) - 1 : current
  return Array.from({ length: Math.round((last + 1) * factor) }, (_, i) => {
    const slot = Math.floor(i / factor)
    const ok = trained.has(slot)
    return { day: i + 1, missed: !ok, text: ok ? JOURNAL[i % JOURNAL.length] : slot === current && !done ? (pausedNow(c, now) ? '违约暂停中 · 暂不能修炼' : '等待修炼') : pausedSlot(c, slot) ? '违约暂停 · 延期一天（不收罚款）' : '未修炼 · 延期一天' }
  }).reverse()
}
/**
 * 修炼过 count 次之后，累计的修炼增长（USDT 分，整数）。
 * 修炼室里显示的数、每天涨多少、最后传承结算，全都从这一个算法出来、在同一处取整，
 * 所以每天的数加起来一定等于最后的结果，不会差一分钱。
 * （增长除不尽天数时，零头按累计四舍五入摊进各天：比如 180 ÷ 11 天，每天是 16.36 或 16.37，11 天合计正好 180.00。）
 */
export const profitAfter = (c: Pick<Contract, 'stage' | 'principal'>, count: number) => Math.round(c.principal * RULES[c.stage].gain / 100 * Math.min(1, Math.max(0, count) / RULES[c.stage].days))
/**
 * 此刻的修炼值（USDT 分，整数）：只有点过修炼的时段才增长。
 * 已经过完的修炼日按整天算；正在过的这一天（点过修炼的话）从零慢慢涨到这一天的数，到点正好涨满。
 */
export function liveCents(c: Contract, now: number) {
  const done = now >= endsAt(c, now), current = dayIndex(c, now), trained = trainedDays(c)
  const full = Math.min(RULES[c.stage].days, trained.filter(i => done || i < current).length)
  const base = profitAfter(c, full)
  const part = !done && trained.includes(current) ? Math.min(1, Math.max(0, (now - c.started) / DAY - current)) : 0
  return c.principal + base + Math.floor((profitAfter(c, full + 1) - base) * part)
}
/** 此刻的修炼值（USDT，两位小数），仅用于展示 */
export const liveValue = (c: Contract, now: number) => liveCents(c, now) / 100
/** 现在能点的修炼次数：还没修满、这一时段还没点过就是 1，否则 0。漏修不能补，但悟空会等你，修满为止 */
export function due(c: Contract, now: number) {
  return c.finishedAt || now < c.started || trainedDays(c).length >= RULES[c.stage].days || trainedNow(c, now) ? 0 : 1
}
/**
 * 每天自己点修炼：点了扣当天的蟠桃、算当天的修炼加成；没点就没有，过后不能补。
 * 周期结束后不管点了几次都进入「传承中」，修炼增长只按点过的次数算。
 */
export function phase(c: Contract, now: number): Phase {
  if (c.finishedAt) return '传承完成'
  if (now < endsAt(c, now)) return '修炼中'
  // 修炼完成但有延期：先缴罚款，缴清才进入传承匹配
  if (penaltyCents(c, now) > 0 && !c.penaltyPaidAt) return '待缴罚款'
  return '传承中'
}
/** AI 分身替我修了几天 */
export const custodyCount = (c: Pick<Contract, 'custodyDays'>) => c.custodyDays?.length ?? 0
/** 这只悟空是否已经交给 AI 托管 */
export const inCustody = (c: Pick<Contract, 'custodyDays'>) => custodyCount(c) > 0
/**
 * 现在交给 AI 托管，能替我修哪几天：今天（还没修的话）和之后所有的天。之前漏掉的不补。
 * 只修炼一天的（石灵）没有托管；已经托管过、周期结束或没有剩余天数时为空。
 */
export function custodySlots(c: Contract, now: number) {
  const days = RULES[c.stage].days
  const left = days - trainedDays(c).length
  if (days <= 1 || c.finishedAt || inCustody(c) || now < c.started || left <= 0) return []
  // 从今天（还没修的话）起连续替你修满余下的天数，不会再延期；之前漏掉的不补
  const first = trainedNow(c, now) ? dayIndex(c, now) + 1 : dayIndex(c, now)
  return Array.from({ length: left }, (_, i) => first + i)
}
/**
 * AI 托管修炼的报价：余下几天、一次要扣多少蟠桃（分）、托管后期满的全部修炼增长（USDT 分）、
 * 以及传承结算时要收的 AI Agent 服务费（USDT 分）——全部修炼增长的 5%，不管之前自己修了几天。和最后的结算是同一个算法。
 */
export function custodyQuote(c: Contract, now: number) {
  const slots = custodySlots(c, now)
  const growth = profitAfter(c, c.completed + slots.length)
  return { slots, days: slots.length, cost: slots.length * RULES[c.stage].daily, growth, fee: Math.round(growth * AI_CUSTODY_FEE_PCT / 100) }
}
/** 这只悟空实际赚到的修炼盈利（USDT 分）：修炼增长减去 AI Agent 服务费（没托管就是修炼增长） */
export const netProfit = (c: Contract) => { const s = settlement(c); return s.profit - s.custodyFee }
export function settlement(c: Contract) {
  // 修炼增长只算点过修炼的次数：一次没点就按原修炼值传承
  const profit = profitAfter(c, c.completed)
  // 传承不收平台手续费。只有交给 AI 托管过的悟空收 AI Agent 服务费：全部修炼增长的 5%
  const fee = 0
  const custodyFee = inCustody(c) ? Math.round(profit * AI_CUSTODY_FEE_PCT / 100) : 0
  // Gas 费：修炼利润的 5%，扣蟠桃（蟠桃不够从到账的 USDT 扣，确认收款时才定）
  const gas = Math.round(profit * GAS_FEE_PCT / 100)
  return { profit, fee, custodyFee, gas, received: c.principal + profit - fee - custodyFee }
}
export function quote(contracts: Contract[], now: number, accelerate: boolean) {
  const items = contracts.filter(c => !c.finishedAt).map(c => {
    const count = due(c, now)
    const cost = count * RULES[c.stage].daily
    const fee = 0
    return { id: c.id, stage: c.stage, count, cost, fee, completed: c.completed }
  }).filter(item => item.count > 0)
  return { items, cost: items.reduce((s, i) => s + i.cost, 0), fee: items.reduce((s, i) => s + i.fee, 0), total: items.reduce((s, i) => s + i.cost + i.fee, 0) }
}
/** 今日应修 = 现在可以点修炼的悟空只数；漏掉的不能补，所以没有待补 */
export function summarize(contracts: Contract[], now: number) {
  const s = { total: 0, byPhase: Object.fromEntries(PHASES.map(p => [p, 0])) as Record<Phase, number>, todayMonkeys: 0, backlog: 0, dueCount: 0 }
  for (const c of contracts) {
    s.byPhase[phase(c, now)] += 1
    s.total += 1
    const d = due(c, now)
    s.dueCount += d
    s.todayMonkeys += d
  }
  return s
}
const ORDER: Phase[] = ['待完成修炼', '待缴罚款', '修炼中', '修炼圆满', '等待传承', '传承中', '传承完成']
/** 先按「现在要处理的事」排，再按召唤日期 */
export function sortContracts(contracts: Contract[], now: number) {
  const rank = (c: Contract) => {
    const p = phase(c, now)
    if (p === '待缴罚款') return 0
    if (p === '修炼中') return due(c, now) > 0 ? 1 : 2
    return ORDER.indexOf(p) + 1
  }
  return [...contracts].sort((a, b) => rank(a) - rank(b) || a.started - b.started)
}
/** 修炼室入口的一句话状态 */
export function roomStatus(contracts: Contract[], now: number): { tone: 'due' | 'ok' | 'idle' | 'empty'; text: string } {
  if (!contracts.length) return { tone: 'empty', text: '' }
  const s = summarize(contracts, now)
  if (s.byPhase.待缴罚款) return { tone: 'due', text: `修炼完成 ${s.byPhase.待缴罚款}只 · 待缴延期罚款` }
  if (s.todayMonkeys) return { tone: 'due', text: `今日待修炼 ${s.todayMonkeys}只` }
  if (s.byPhase.传承完成) return { tone: 'ok', text: `承接人已支付 ${s.byPhase.传承完成}只 · 待确认收款` }
  if (s.byPhase.修炼中) return { tone: 'ok', text: `修炼中 ${s.byPhase.修炼中}只` }
  if (s.byPhase.等待传承) return { tone: 'idle', text: `修炼圆满 ${s.byPhase.等待传承}只 · 等待传承` }
  if (s.byPhase.修炼圆满) return { tone: 'idle', text: `修炼圆满 ${s.byPhase.修炼圆满}只` }
  return { tone: 'idle', text: `修炼完成 ${s.byPhase.传承中}只 · 待召唤` }
}
export function createPreview(now = Date.now()): PreviewState {
  const make = (stage: Stage, ago: number, completed: number, suffix = '', principal = RULES[stage].cost): Contract => ({ id: `demo-${stage}${suffix}`, stage, principal: Math.round(principal * 100), started: now - ago * DAY, completed: Math.min(completed, RULES[stage].days) })
  return { version: 2, balance: 128650, contracts: [
    make('stone_spirit', .3, 0),
    make('spirit_monkey', .4, 0, '-a', 120), make('spirit_monkey', 1.3, 1, '-b', 90), make('spirit_monkey', 2.6, 2, '-c', 150),
    make('wukong', 3.5, 4, '-a', 300), make('wukong', 6.2, 5, '-b', 260),
    make('battle_wukong', 4.3, 5, '-a', 700), make('battle_wukong', 9.1, 8, '-b', 1000),
    make('great_sage', 4.3, 5, '-a', 1500), make('great_sage', 13.1, 12, '-b', 2200),
    make('destiny_sage', 15.2, 15, '-a', 3200), { ...make('destiny_sage', 16, 15, '-b', 4200), finishedAt: now - DAY * .1 },
  ], history: [{ ...make('stone_spirit', 4, 1, '-past'), finishedAt: now - 2 * DAY, claimedAt: now - 2 * DAY }] }
}
export function isPreview(value: unknown): value is PreviewState {
  if (!value || typeof value !== 'object') return false
  const s = value as PreviewState
  const valid = (c: Contract) => c && typeof c.id === 'string' && Object.hasOwn(RULES, c.stage) && Number.isSafeInteger(c.principal) && c.principal >= 0 && Number.isFinite(c.started) && Number.isInteger(c.completed) && c.completed >= 0 && c.completed <= RULES[c.stage].days && (c.finishedAt === undefined || Number.isFinite(c.finishedAt)) && (c.penaltyPaidAt === undefined || Number.isFinite(c.penaltyPaidAt)) && (c.custodyDays === undefined || (Array.isArray(c.custodyDays) && c.custodyDays.length <= c.completed && c.custodyDays.every(d => Number.isInteger(d) && d >= 0 && d < RULES[c.stage].days + 3650) && new Set(c.custodyDays).size === c.custodyDays.length)) && (c.trainedDays === undefined || (Array.isArray(c.trainedDays) && c.trainedDays.length === c.completed && c.trainedDays.every(i => Number.isInteger(i) && i >= 0 && i < RULES[c.stage].days + 3650) && new Set(c.trainedDays).size === c.trainedDays.length)) && (c.contractedAt === undefined || (Number.isFinite(c.contractedAt) && c.contractedAt >= c.started)) && (c.trainingCompletedAt === undefined || (Number.isFinite(c.trainingCompletedAt) && c.trainingCompletedAt >= c.started)) && (c.answers === undefined || (!!c.answers && typeof c.answers === 'object' && !Array.isArray(c.answers) && Object.entries(c.answers).every(([day, v]) => /^\d+$/.test(day) && (v === 0 || v === 1))))
  return s.version === 2 && Number.isSafeInteger(s.balance) && s.balance >= 0 && Array.isArray(s.contracts) && Array.isArray(s.history) && s.contracts.every(valid) && s.history.every(c => valid(c) && Number.isFinite(c.claimedAt)) && new Set([...s.contracts, ...s.history].map(c => c.id)).size === s.contracts.length + s.history.length
}
export type Action = { type: 'train'; ids: string[]; accelerate: boolean; expected: number } | { type: 'custody'; id: string; expected: number } | { type: 'penalty'; id: string; expected: number } | { type: 'claim'; id: string } | { type: 'answer'; id: string; day: number; pick: 0 | 1 } | { type: 'scenario'; id: string; scenario: Phase } | { type: 'reset' } | { type: 'empty' } | { type: 'poor' }
export function transition(state: PreviewState, action: Action, now: number): { state: PreviewState; message: string } {
  if (action.type === 'reset') return { state: createPreview(now), message: '演示存档已重置' }
  if (action.type === 'empty') return { state: { ...state, contracts: [] }, message: '当前悟空已清空，演示历史保留' }
  if (action.type === 'poor') return { state: { ...state, balance: 0 }, message: '已模拟余额不足，可重置恢复' }
  if (action.type === 'train') {
    if (action.accelerate) return { state, message: '仅补齐当前已到期修炼，无额外费用，原生命周期不变。' }
    if (state.contracts.some(c => action.ids.includes(c.id) && pausedNow(c, now))) return { state, message: '违约暂停中，暂时不能修炼。悟空会等你，暂停期间延期的天数不收延期罚款。' }
    const q = quote(state.contracts.filter(c => action.ids.includes(c.id)), now, action.accelerate)
    if (!q.items.length) return { state, message: '现在没有可修炼的悟空：今日已修炼，或修炼周期已结束' }
    if (q.total !== action.expected) return { state, message: '修炼状态已变化，请重新确认费用' }
    if (state.balance < q.total) return { state, message: '蟠桃不足' }
    return { state: { ...state, balance: state.balance - q.total, contracts: state.contracts.map(c => { const count = q.items.find(i => i.id === c.id)?.count ?? 0; return count ? { ...c, completed: c.completed + 1, trainedDays: [...trainedDays(c), dayIndex(c, now)], trainingCompletedAt: c.completed + 1 === RULES[c.stage].days ? now : c.trainingCompletedAt } : c }) }, message: `${q.items.length}只悟空已修炼，消耗 ${money(q.total)} 蟠桃` }
  }
  const c = state.contracts.find(c => c.id === action.id)
  if (!c) return { state, message: '这只悟空已归档' }
  if (action.type === 'answer') {
    // 回它一个字：只有修炼过的那天才能回，回了不能改；不影响蟠桃和修炼值
    if (!trainedDays(c).includes(action.day) || c.answers?.[action.day] !== undefined || (action.pick !== 0 && action.pick !== 1)) return { state, message: '' }
    return { state: { ...state, contracts: state.contracts.map(item => item.id === c.id ? { ...item, answers: { ...item.answers, [action.day]: action.pick } } : item) }, message: '' }
  }
  if (action.type === 'custody') {
    if (pausedNow(c, now)) return { state, message: '违约暂停中，暂时不能召唤悟空分身。暂停结束后再来。' }
    // AI 托管修炼：余下天数的蟠桃现在一次扣完，这些天记为已修炼（到了那天自动算加成）；托管费等传承结算时再收
    const q = custodyQuote(c, now)
    if (!q.days) return { state, message: RULES[c.stage].days <= 1 ? '这只悟空只修炼一天，不需要悟空分身。' : inCustody(c) ? '这只悟空已经召唤了悟空分身。' : '没有可以交给悟空分身的天数：修炼周期已结束，或余下的天数都已修炼。' }
    if (q.cost !== action.expected) return { state, message: '修炼状态已变化，请重新确认费用' }
    if (state.balance < q.cost) return { state, message: '蟠桃不足' }
    const completed = c.completed + q.days
    return { state: { ...state, balance: state.balance - q.cost, contracts: state.contracts.map(item => item.id === c.id ? { ...item, completed, trainedDays: [...trainedDays(c), ...q.slots], custodyDays: q.slots, trainingCompletedAt: completed === RULES[c.stage].days ? now : item.trainingCompletedAt } : item) }, message: `悟空分身已召唤：余下 ${shownDays(c.stage, q.days)} 天自动修炼` }
  }
  if (action.type === 'penalty') {
    // 缴延期罚款：延期几天罚几天的修炼蟠桃，缴清后这只悟空进入传承匹配
    if (phase(c, now) !== '待缴罚款') return { state, message: '这只悟空现在不需要缴罚款。' }
    const cost = penaltyCents(c, now)
    if (cost !== action.expected) return { state, message: '罚款金额已变化，请重新确认' }
    if (state.balance < cost) return { state, message: '蟠桃不足' }
    return { state: { ...state, balance: state.balance - cost, contracts: state.contracts.map(item => item.id === c.id ? { ...item, penaltyPaidAt: now, penaltyCents: cost } : item) }, message: '罚款已缴清，这只悟空进入传承匹配。' }
  }
  if (action.type === 'claim') {
    if (phase(c, now) !== '传承完成') return { state, message: '需修炼周期结束、承接人完成支付结算后方可确认' }
    return { state: { ...state, contracts: state.contracts.filter(item => item.id !== c.id), history: [{ ...c, claimedAt: now }, ...state.history] }, message: '已确认传承所得（USDT），本次传承已归档' }
  }
  const days = RULES[c.stage].days
  const changed = { ...c, finishedAt: undefined, trainedDays: undefined, custodyDays: undefined, started: now - DAY * .2, completed: 0 } as Contract
  if (action.scenario === '待完成修炼') Object.assign(changed, { started: now - DAY * (days + .2), completed: days - 1 })
  if (action.scenario === '修炼圆满') changed.completed = days
  if (action.scenario === '传承中' || action.scenario === '传承完成') Object.assign(changed, { started: now - DAY * (days + .2), completed: days })
  if (action.scenario === '传承完成') changed.finishedAt = now
  return { state: { ...state, contracts: state.contracts.map(item => item.id === c.id ? changed : item) }, message: `仅演示：已切换为${action.scenario}` }
}
