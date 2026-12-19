'use client'

import { PeachText } from './peach-value'
import Link from 'next/link'
import { useState } from 'react'
import { ChevronRight, Hourglass, ScrollText } from 'lucide-react'
import { LEVELS, type Stage } from '@/lib/game-data'
import { RULES, contractDay, dateTime, delaySlots, endsAt, money, netProfit, penaltyCents, phase, settlement, type Contract } from '@/lib/cultivation-preview'
import { liveTradeFor, nextMatchAfter, type Trade } from '@/lib/trade'
import { useProduct } from './product-provider'
import { rankingPeriod } from '@/lib/ranking'
import { UsdtValue } from './peach-value'
import { useCultivationPreview } from './cultivation-preview-provider'
import { SettlementFacts as SettlementDetails } from './settlement-dialog'
import { PageBar } from './profile-ui'

export function CultivationHistory() {
  const { state, now } = useCultivationPreview()
  const trades = useProduct().state?.trades ?? []
  const [filter, setFilter] = useState<Stage | 'all'>('all')
  const entries = state.history.filter(c => filter === 'all' || c.stage === filter)
  // 待传承：修炼期满、还没确认收款的悟空（确认收款后从这里移到下面的「传承完成」）
  const allPending = state.contracts.filter(c => phase(c, now) !== '修炼中')
  const pending = allPending.filter(c => filter === 'all' || c.stage === filter)
  const total = state.history.reduce((sum, c) => sum + netProfit(c), 0)
  const todayStart = rankingPeriod(now, false).from
  const today = state.history.filter(c => c.claimedAt >= todayStart).reduce((sum, c) => sum + netProfit(c), 0)
  return <div className="house-overview space-y-5">
    <PageBar title="传承历史" back="/house" />
    {/* 个人召唤盈利：自己召唤的悟空修炼完传承出去，实际到手的修炼盈利（扣掉 AI Agent 服务费） */}
    <section className="profit-summary" aria-label="我的召唤盈利">
      <p className="text-[12px] text-[var(--gold-200)]">累计召唤盈利</p>
      <p className="mt-1"><UsdtValue cents={total} size="xl" sign={total > 0 ? '+' : undefined} /></p>
      <dl className="profit-summary-facts">
        <div><dt>今日盈利</dt><dd><UsdtValue cents={today} size="sm" sign={today > 0 ? '+' : undefined} /></dd></div>
        <div><dt>待传承</dt><dd><span className="num" data-no-i18n>{allPending.length}</span> 只</dd></div>
        <div><dt>传承完成</dt><dd><span className="num" data-no-i18n>{state.history.length}</span> 只</dd></div>
      </dl>
    </section>
    {(state.history.length > 0 || allPending.length > 0) && <><div className="relation-filter" role="group" aria-label="按悟空类型筛选历史">{[{ id: 'all', name: '全部' }, ...LEVELS].map(item => <button type="button" key={item.id} onClick={() => setFilter(item.id as Stage | 'all')} aria-pressed={filter === item.id}>{item.name}</button>)}</div>
    <p className="page-intro">待传承 {pending.length} 条 · 传承完成 {entries.length} 条</p></>}
    {pending.length > 0 && <section aria-labelledby="pending-title" className="space-y-3"><h2 id="pending-title" className="profile-heading">待传承 · {pending.length}</h2><ul className="space-y-3">{pending.map(c => <PendingRow key={c.id} contract={c} trade={liveTradeFor(trades, c.id)} now={now} />)}</ul></section>}
    {pending.length > 0 && entries.length > 0 && <h2 className="profile-heading">传承完成 · {entries.length}</h2>}
    {entries.length ? <ul className="space-y-4">{entries.map(c => <li key={c.id} className="read-panel px-4 py-5"><div className="mb-5 flex items-start justify-between gap-2"><div><h2 className="font-display text-lg font-semibold text-amber-100">{RULES[c.stage].name}</h2><p className="mt-1 text-xs text-stone-400">{contractDay(c.started)}结缘 · 传承 {dateTime(c.finishedAt ?? c.claimedAt)}</p></div><span className="shrink-0 rounded-full border border-[#7fd49a66] px-2 py-0.5 text-xs text-[#9be3b0]">传承完成</span></div><SettlementDetails contract={c} /></li>)}</ul> : pending.length ? null : <div className="read-panel px-4 py-16 text-center"><ScrollText className="mx-auto mb-4 size-8 text-amber-200/50" /><h2 className="font-display text-base text-amber-100">暂无{filter === 'all' ? '' : RULES[filter].name}传承记录</h2><p className="mt-3 text-xs leading-6 text-stone-400">悟空修炼期满后会出现在「待传承」，确认收款后变成「传承完成」。</p><Link href="/house" className="cultivation-secondary mt-5">返回洞府</Link></div>}
  </div>
}

/** 一只待传承的悟空：还没匹配到承接人（待召唤）/ 等承接人支付 / 承接人已付、等我确认收款 */
function PendingRow({ contract: c, trade, now }: { contract: Contract; trade?: Trade; now: number }) {
  const paid = trade?.status === 'awaiting_confirm'
  const fined = phase(c, now) === '待缴罚款'
  const status = fined ? '待缴延期罚款' : !trade ? '待召唤' : paid ? '待确认收款' : '等待承接人支付'
  const sub = fined ? `延期 ${delaySlots(c, now)} 天完成，缴清 ${money(penaltyCents(c, now))} 蟠桃罚款后进入匹配` : !trade ? `预计 ${dateTime(nextMatchAfter(c.stage, Math.max(endsAt(c, now), now)))} 匹配承接人` : paid ? '承接人已支付，核实到账后点确认收款' : `已匹配承接人，${dateTime(trade.deadline)} 前完成支付`
  const body = <>
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0"><h3 className="font-display text-lg font-semibold text-amber-100">{RULES[c.stage].name}</h3><p className="mt-1 text-xs text-stone-400">{contractDay(c.started)}结缘 · 修炼期满 {dateTime(endsAt(c, now))}</p></div>
      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs ${paid ? 'border-[#f0c46a99] text-[#ffd27a]' : 'border-[#c59b5255] text-[var(--gold-200)]'}`}>{status}</span>
    </div>
    <div className="mt-4 flex items-end justify-between gap-3">
      <p className="flex items-center gap-1.5 text-xs leading-5 text-stone-300"><Hourglass className="size-3.5 shrink-0 text-[var(--gold-300)]" aria-hidden /><span><PeachText>{sub}</PeachText></span></p>
      <div className="shrink-0 text-right"><UsdtValue cents={settlement(c).received} size="sm" /><p className="text-[11px] text-stone-400">预计应收</p></div>
    </div>
    {paid && <span className="cultivation-primary ornate-short btn-compact mt-4 flex w-full items-center justify-center gap-1">去确认收款<ChevronRight className="size-4" aria-hidden /></span>}
    {fined && <span className="cultivation-primary ornate-short btn-compact mt-4 flex w-full items-center justify-center gap-1">去缴纳罚款<ChevronRight className="size-4" aria-hidden /></span>}
  </>
  if (fined) return <li><Link href={`/house/room/${c.stage}`} className="read-panel block px-4 py-5">{body}</Link></li>
  return <li>{trade ? <Link href={`/me/trades/${encodeURIComponent(trade.id)}`} className="read-panel block px-4 py-5">{body}</Link> : <div className="read-panel px-4 py-5">{body}</div>}</li>
}
