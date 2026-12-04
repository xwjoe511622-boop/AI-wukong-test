import { LEVEL_BY_ID } from './game-data'
import { DAY, RULES, dayIndex, delaySlots, endsAt, liveCents, phase, profitAfter, shownDays, trainedDays, type Contract, type HistoryEntry } from './cultivation-preview'
import type { ProductState } from './product-state'

/**
 * 修炼记录：一只悟空一张卡片（不再是一次修炼一行的流水账）。
 * 卡片上是这只悟空的全貌：修炼到第几天、一共消耗多少蟠桃、修炼值从多少涨到多少；
 * 点开是每一天的明细，漏修的那天明确标「未修炼」。
 */
export type CultivationDay = { day: number; date: number; state: 'trained' | 'missed' | 'waiting'; cents: number }
export type CultivationRecord = {
  id: string
  stage: string
  realm: string
  name: string
  started: number
  /** 待召唤：修炼完成，还没有匹配到承接人；传承中：已匹配，等对方支付 */
  status: '修炼中' | '待缴罚款' | '待召唤' | '传承中' | '待确认收款' | '已传承'
  /** 今天还没修炼（只对修炼中的有意义） */
  due: boolean
  doneDays: number
  totalDays: number
  missedDays: number
  spentCents: number
  /** 这个阶段修炼不消耗蟠桃 */
  free: boolean
  fromCents: number
  /** 现在的修炼值；修炼期满之后就是期满的修炼值 */
  nowCents: number
  days: CultivationDay[]
  href: string
}

function one(c: Contract | HistoryEntry, now: number, passed: boolean, matched = false): CultivationRecord {
  const rule = RULES[c.stage], level = LEVEL_BY_ID[c.stage], factor = rule.dayFactor
  const end = endsAt(c, now)
  const over = passed || now >= end
  const trained = new Set(trainedDays(c))
  const current = over ? -1 : dayIndex(c, now)
  // 按召唤后的修炼时段一天天列（体验版一次修炼管好几天，摊到每一天上）；漏修的那天标出来，完成就晚一天
  const slots = over ? Math.round((end - c.started) / DAY) : current + 1
  const shown = Math.round(slots * factor)
  const perDay = Math.round(rule.daily / factor)
  const days = Array.from({ length: shown }, (_, i): CultivationDay => {
    const slot = Math.floor(i / factor)
    const ok = trained.has(slot)
    return { day: i + 1, date: c.started + slot * DAY, state: ok ? 'trained' : slot === current ? 'waiting' : 'missed', cents: ok ? perDay : 0 }
  })
  const p = phase(c, now)
  return {
    id: c.id, stage: c.stage, realm: level.realm, name: level.name, started: c.started,
    status: passed ? '已传承' : p === '修炼中' ? '修炼中' : p === '待缴罚款' ? '待缴罚款' : p === '传承完成' ? '待确认收款' : matched ? '传承中' : '待召唤',
    due: !over && !trained.has(current),
    doneDays: shownDays(c.stage, c.completed), totalDays: rule.cycleDays, missedDays: passed ? 0 : delaySlots(c, now),
    spentCents: c.completed * rule.daily, free: rule.daily === 0,
    fromCents: c.principal, nowCents: over ? c.principal + profitAfter(c, c.completed) : liveCents(c, now),
    days,
    href: passed ? '/house/history' : `/house/room/${c.stage}`,
  }
}

export function cultivationRecords(state: Pick<ProductState, 'contracts' | 'history'> & Partial<Pick<ProductState, 'trades'>> | null | undefined, now: number): CultivationRecord[] {
  if (!state) return []
  const rank = { 待缴罚款: 0, 修炼中: 0, 待召唤: 1, 传承中: 1, 待确认收款: 1, 已传承: 2 }
  return [...state.contracts.map(c => one(c, now, false, !!(state.trades ?? []).find(t => t.contractId === c.id && t.status !== 'overdue'))), ...state.history.map(c => one(c, now, true))]
    .sort((a, b) => rank[a.status] - rank[b.status] || Number(b.due) - Number(a.due) || b.started - a.started)
}
