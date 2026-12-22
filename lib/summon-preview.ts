import { LEVELS, LEVEL_BY_ID, RESERVATION_CUTOFF_MINUTES, MATCH_WINDOW_HOURS, CAST_WINDOW_MINUTES, type Stage } from './game-data'
export { CAST_WINDOW_MINUTES }
import { todayOccurrence, splitDuration } from './schedule'

// 换键让旧演示记录自然失效（修炼值改以 USDT 计，蟠桃仅暂扣召唤消耗）
export const SUMMON_PREVIEW_KEY = 'wukong-summon-preview-v4'
/**
 * paid = 点「召唤」时暂扣的召唤蟠桃（分）；修炼蟠桃不暂扣，进洞府后每天点修炼时才扣。
 * 召唤失败全部退还；悟空进洞府时正式扣除；召唤成功却逾期未支付，全部转给传承人。
 * amount = 本轮修炼值（USDT 分），不占用蟠桃
 */
export type Entry = { key: string; stage: Stage; date: string; deadline: number; paid: number; amount?: number; enteredAt: number; /** 召唤周期内玩家点下「召唤」的时刻 */ summonedAt?: number; /** missed：开启后 10 分钟内没点「确认召唤」，不参与匹配，召唤蟠桃罚没 */ status: 'waiting' | 'success' | 'refunded' | 'forfeited' | 'missed'; settledAt?: number; adoptedAt?: number; summonFee?: number }
export type PreviewState = { version: 2; balance: number; offset: number; entries: Entry[] }
export type PreviewAction = { type: 'join'; stage: Stage; now: number } | { type: 'settle'; key: string; result: 'success' | 'refunded'; now: number } | { type: 'clock'; offset: number } | { type: 'poor' } | { type: 'reset' }
export const initialPreview = (): PreviewState => ({ version: 2, balance: 128650, offset: 0, entries: [] })
export const isStage = (value: unknown): value is Stage => typeof value === 'string' && LEVELS.some(l => l.id === value)
export const peachText = (cents: number) => (cents / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const peachWhole = (value: number) => value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
export const rangeText = (stage: Stage) => `${peachWhole(LEVEL_BY_ID[stage].rangeMin)}–${peachWhole(LEVEL_BY_ID[stage].rangeMax)}`
export const costCents = (stage: Stage) => Math.round(LEVEL_BY_ID[stage].cost * 100)
/** 整个周期的修炼蟠桃（分）= 每日修炼 × 修炼天数；每天点修炼时扣当天那一份，仅用于展示 */
export const trainCents = (stage: Stage) => Math.round(LEVEL_BY_ID[stage].perCycleCost * LEVEL_BY_ID[stage].cycleDays * 100)
/** 点「召唤」时暂扣的蟠桃（分）= 召唤蟠桃 */
export const lockCents = (stage: Stage) => Math.round(LEVEL_BY_ID[stage].summonCost * 100)
export function beijingDate(now: number) { return new Date(now + 8 * 3600000).toISOString().slice(0, 10) }
const DAY_MS = 86_400_000
// 轮次从 2026-09-29（北京时间）起算，第一轮为该日；七境统一同轮
const ROUND_EPOCH = Date.UTC(2026, 8, 29) - 8 * 3600000
/** 页面上显示的轮次名：现阶段统一为第一轮 */
export const ROUND_LABEL = '第一轮'
export function roundNumber(now: number) { return Math.max(1, Math.floor((now - ROUND_EPOCH) / DAY_MS) + 1) }
/**
 * 没有接入真实撮合时，用场次 key 确定性地模拟「别的玩家在周期开始后 1–9 分钟点下召唤」，
 * 用来给传承中的悟空匹配承接人。
 */
export function matchDelay(key: string) {
  let hash = 0
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return (1 + hash % 9) * 60_000
}
export const WINDOW_MS = MATCH_WINDOW_HOURS * 3600_000
/**
 * 本场次出结果的时刻：截止前点过「召唤」的玩家不用再操作，
 * 召唤周期一开始系统就自动匹配并公布结果（名额由后端决定，这里先按模拟结果处理）。
 */
export const matchAt = (entry: Pick<Entry, 'deadline'>) => entry.deadline
/**
 * 开启后的 10 分钟：已经报名（截止前点过「召唤」）的人要在这 10 分钟内再点一次「确认召唤」才参与匹配；
 * 10 分钟内什么时候点都一样，不分先后。10 分钟到统一公布结果；没点的不参与匹配，召唤蟠桃罚没。
 */
export const CAST_WINDOW_MS = CAST_WINDOW_MINUTES * 60_000
/** 「确认召唤」截止的时刻 = 结果揭晓的时刻 */
export const castEnd = (entry: Pick<Entry, 'deadline'>) => matchAt(entry) + CAST_WINDOW_MS
export const resultAt = castEnd
/** 开启前多久进入「即将开启」的倒数 */
export const MATCH_LEAD_MS = 10_000
/** 开启前几分钟提醒一次 */
export const REMIND_BEFORE_MINUTES = [10, 1]
/**
 * 一场召唤此刻处在哪一步：soon 即将开启（最后 10 秒）、cast 已开启待点「确认召唤」、matching 已召唤正在匹配；其余为 null
 */
export const matchStage = (entry: Pick<Entry, 'deadline' | 'status' | 'summonedAt'>, now: number): 'soon' | 'cast' | 'matching' | null => {
  if (entry.status !== 'waiting') return null
  if (now >= matchAt(entry)) return now >= castEnd(entry) ? 'matching' : entry.summonedAt ? 'matching' : 'cast'
  return now >= matchAt(entry) - MATCH_LEAD_MS ? 'soon' : null
}
/** 每晚几点（北京时间）起可以召唤次日的悟空 */
export const NEXT_DAY_OPEN_HOUR = 19
/**
 * 某个仙境此刻面对的是哪一轮。
 * 每晚 19:00（北京时间）起开放次日的召唤：19:00 之后看到的是明天那一轮，可以提前点召唤；
 * 当天这一轮结束后到 19:00 之间是「已结束，等 19:00 开放」。
 */
export function roundFor(stage: Stage, now: number) {
  const today = beijingDate(now)
  const reopen = Date.parse(`${today}T${String(NEXT_DAY_OPEN_HOUR).padStart(2, '0')}:00:00+08:00`)
  // 19:00 之后算明天那一轮
  const ref = now >= reopen ? Date.parse(`${today}T00:00:00+08:00`) + DAY_MS : now
  const date = beijingDate(ref)
  const deadline = todayOccurrence(LEVEL_BY_ID[stage].summonHour, new Date(ref)).getTime()
  const cutoff = deadline - RESERVATION_CUTOFF_MINUTES * 60_000
  const open = now < cutoff
  // deadline = 召唤周期开始；周期结束后本轮才算结束
  const windowEnd = deadline + WINDOW_MS
  const matching = now >= deadline && now < windowEnd
  const ended = now >= windowEnd
  // 本轮结束后，当晚 19:00 起可以召唤次日的
  const nextOpen = reopen
  return { key: `${date}:${stage}`, date, deadline, cutoff, windowEnd, open, matching, ended, nextOpen, /** 这一轮是明天的（今晚 19:00 之后提前开放） */ tomorrow: date !== today, waiting: now >= cutoff && now < deadline, left: Math.max(0, (open ? cutoff : ended ? nextOpen : matching ? windowEnd : deadline) - now), number: roundNumber(now) }
}
/** 本轮修炼在修炼范围中的位置 0–1 */
export function rangePosition(stage: Stage) {
  const level = LEVEL_BY_ID[stage]
  return Math.min(1, Math.max(0, (level.cost - level.rangeMin) / (level.rangeMax - level.rangeMin)))
}
/** 往期轮次的修炼值（演示，确定性生成，落在修炼范围内） */
export function pastRoundValue(stage: Stage, round: number) {
  const level = LEVEL_BY_ID[stage]
  const seed = Math.abs(Math.sin(round * 12.9898 + level.order * 78.233)) % 1
  const span = level.rangeMax - level.rangeMin
  return Math.round(level.rangeMin + span * (0.25 + seed * 0.55))
}
export function roundHistory(stage: Stage, now: number, count = 6) {
  const current = roundNumber(now)
  return Array.from({ length: Math.min(count, current) }, (_, i) => {
    const round = current - i
    return { round, value: i === 0 ? LEVEL_BY_ID[stage].cost : pastRoundValue(stage, round), current: i === 0 }
  })
}
export function durationText(ms: number) { const { h, m, s } = splitDuration(ms); return `${h}:${m}:${s}` }
export function durationParts(ms: number) { const { h, m, s } = splitDuration(ms); return [h, m, s] }
export function participantCount(state: PreviewState, stage: Stage, now: number) {
  const round = roundFor(stage, now)
  const base = [128, 96, 76, 64, 53, 42, 0][LEVEL_BY_ID[stage].order]
  return base + Number(state.entries.some(e => e.key === round.key))
}
export function transition(state: PreviewState, action: PreviewAction): { state: PreviewState; message: string } {
  if (action.type === 'reset') return { state: initialPreview(), message: '演示记录已重置，不影响真实存档。' }
  if (action.type === 'poor') return { state: { ...state, balance: 0 }, message: '已模拟蟠桃不足，仅修改演示余额。' }
  if (action.type === 'clock') return Number.isFinite(action.offset) ? { state: { ...state, offset: action.offset }, message: '演示时钟已切换。' } : { state, message: '无效时间。' }
  if (!Number.isFinite(action.now)) return { state, message: '无效时间。' }
  if (action.type === 'join') {
    if (!LEVEL_BY_ID[action.stage].isOpen) return { state, message: `${LEVEL_BY_ID[action.stage].name}尚未开放，暂不可召唤。` }
    const round = roundFor(action.stage, action.now)
    if (!round.open) return { state, message: '本轮召唤已截止，可继续参与后续召唤。' }
    if (state.entries.some(e => e.key === round.key)) return { state, message: '已参与本轮召唤，无需重复提交。' }
    const summonFee = Math.round(LEVEL_BY_ID[action.stage].summonCost * 100)
    const paid = lockCents(action.stage)
    if (state.balance < paid) return { state, message: '蟠桃不足，无法参与本次召唤。' }
    const entry: Entry = { key: round.key, date: round.date, deadline: round.deadline, stage: action.stage, paid, amount: costCents(action.stage), summonFee, enteredAt: action.now, status: 'waiting' }
    return { state: { ...state, balance: state.balance - paid, entries: [...state.entries, entry] }, message: `已参与召唤。${LEVEL_BY_ID[action.stage].summonStartTime} 开启后 ${CAST_WINDOW_MINUTES} 分钟内请点「确认召唤」；${paid ? '已暂扣召唤蟠桃，未确认将视为放弃、不予退还，确认但未匹配成功全额退还' : '本阶段不消耗蟠桃'}。` }
  }
  const entry = state.entries.find(e => e.key === action.key)
  if (!entry || entry.status !== 'waiting') return { state, message: '没有召唤中的记录，或本轮已完成召唤。' }
  if (action.now < matchAt(entry)) return { state, message: '尚未召唤，不能展示结果。' }
  const success = action.result === 'success'
  const status = success ? 'success' as const : 'refunded' as const
  return { state: { ...state, balance: state.balance + (success ? 0 : entry.paid), entries: state.entries.map(e => e.key === entry.key ? { ...e, status, settledAt: action.now } : e) }, message: success ? `召唤成功，请在规定时间内完成支付结算，${LEVEL_BY_ID[entry.stage].name}随后进入洞府。` : '本轮召唤失败，暂扣的蟠桃已全额退还，可继续参与后续召唤。' }
}
export function parsePreview(raw: string): PreviewState {
  const data = JSON.parse(raw)
  if (!data || data.version !== 2 || !Number.isSafeInteger(data.balance) || data.balance < 0 || data.balance > 1e12 || !Number.isFinite(data.offset) || Math.abs(data.offset) > 36600 * 86400000 || !Array.isArray(data.entries) || data.entries.length > 10000) throw new Error('无效演示存档')
  const keys = new Set<string>()
  for (const e of data.entries) {
    if (!e || !isStage(e.stage) || !Number.isFinite(e.enteredAt) || Math.abs(e.enteredAt) > 8e12) throw new Error('无效召唤记录')
    const round = roundFor(e.stage, e.enteredAt)
    if (e.key !== round.key || e.date !== round.date || e.deadline !== round.deadline || e.enteredAt >= e.deadline || keys.has(e.key) || !Number.isSafeInteger(e.paid) || e.paid < 0 || (e.summonedAt !== undefined && (!Number.isFinite(e.summonedAt) || e.summonedAt < e.deadline || e.summonedAt >= e.deadline + CAST_WINDOW_MS)) || (e.amount !== undefined && (!Number.isSafeInteger(e.amount) || e.amount < 0)) || (e.summonFee !== undefined && (!Number.isSafeInteger(e.summonFee) || e.summonFee < 0)) || !['waiting', 'success', 'refunded', 'forfeited', 'missed'].includes(e.status) || (e.status !== 'waiting' && (!Number.isFinite(e.settledAt) || e.settledAt < e.deadline))) throw new Error('无效召唤记录')
    keys.add(e.key)
  }
  return { version: 2, balance: data.balance, offset: data.offset, entries: data.entries }
}
