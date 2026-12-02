'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, ScrollText } from 'lucide-react'
import { LEVELS, type Stage } from '@/lib/game-data'
import { RULES, contractDay, dateTime, netProfit } from '@/lib/cultivation-preview'
import { rankingPeriod } from '@/lib/ranking'
import { UsdtValue } from './peach-value'
import { useCultivationPreview } from './cultivation-preview-provider'
import { SettlementFacts as SettlementDetails } from './settlement-dialog'
import { PageBar } from './profile-ui'

export function CultivationHistory() {
  const { state, now } = useCultivationPreview()
  const [filter, setFilter] = useState<Stage | 'all'>('all')
  const entries = state.history.filter(c => filter === 'all' || c.stage === filter)
  const total = state.history.reduce((sum, c) => sum + netProfit(c), 0)
  const todayStart = rankingPeriod(now, false).from
  const today = state.history.filter(c => c.claimedAt >= todayStart).reduce((sum, c) => sum + netProfit(c), 0)
  return <div className="house-overview space-y-5">
    <PageBar title="传承历史" back="/house" />
    {/* 个人召唤盈利：自己召唤的悟空修炼完传承出去，实际到手的修炼盈利（扣掉 AI 托管费） */}
    <section className="profit-summary" aria-label="我的召唤盈利">
      <p className="text-[12px] text-[var(--gold-200)]">累计召唤盈利</p>
      <p className="mt-1"><UsdtValue cents={total} size="xl" sign={total > 0 ? '+' : undefined} /></p>
      <dl className="profit-summary-facts">
        <div><dt>今日盈利</dt><dd><UsdtValue cents={today} size="sm" sign={today > 0 ? '+' : undefined} /></dd></div>
        <div><dt>已传承</dt><dd><span className="num" data-no-i18n>{state.history.length}</span> 只</dd></div>
      </dl>
      <p className="mt-3 text-[11.5px] leading-5 text-[var(--profile-muted)]">召唤盈利 = 修炼增长 − AI 托管费（托管过才收）。每传承一只，计入一笔。</p>
    </section>
    {state.history.length > 0 && <><div className="relation-filter" role="group" aria-label="按悟空类型筛选历史">{[{ id: 'all', name: '全部' }, ...LEVELS].map(item => <button type="button" key={item.id} onClick={() => setFilter(item.id as Stage | 'all')} aria-pressed={filter === item.id}>{item.name}</button>)}</div>
    <p className="page-intro">共 {entries.length} 条传承记录</p></>}
    {entries.length ? <ul className="space-y-4">{entries.map(c => <li key={c.id} className="read-panel px-4 py-5"><div className="mb-5 flex items-start justify-between gap-2"><div><h2 className="font-display text-lg font-semibold text-amber-100">{RULES[c.stage].name}</h2><p className="mt-1 text-xs text-stone-400">{contractDay(c.started)}结缘 · 传承 {dateTime(c.finishedAt ?? c.claimedAt)}</p></div><span className="text-xs text-amber-200">传承完成 · 已到账</span></div><SettlementDetails contract={c} /></li>)}</ul> : <div className="read-panel px-4 py-16 text-center"><ScrollText className="mx-auto mb-4 size-8 text-amber-200/50" /><h2 className="font-display text-base text-amber-100">暂无{filter === 'all' ? '' : RULES[filter].name}传承记录</h2><p className="mt-3 text-xs leading-6 text-stone-400">传承完成并确认收款后，可以在这里查看。</p><Link href="/house" className="cultivation-secondary mt-5">返回洞府</Link></div>}
  </div>
}
