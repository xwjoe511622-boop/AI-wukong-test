'use client'

import { Gift } from 'lucide-react'
import { PREHEAT, SUMMON_BONUS } from '@/lib/game-data'
import { dateTime, money } from '@/lib/cultivation-preview'
import { summonedTotal } from '@/lib/product-state'
import { PeachValue } from './peach-value'
import { useProduct } from './product-provider'

/**
 * 召唤达标奖励：召唤到手（悟空进了洞府）的修炼值累计满 5,000 USDT，送 500 蟠桃，只送一次。
 * 奖励写成一句话、蟠桃用大字；没达成时显示还差多少，达成后显示发放时间
 */
export function SummonProgress() {
  const { state } = useProduct()
  if (!state) return null
  const target = SUMMON_BONUS.thresholdUsdt * 100
  const total = summonedTotal(state)
  const got = state.summonBonus
  const pct = got ? 100 : Math.min(100, Math.floor(total / target * 1000) / 10)
  return <section className={`summon-progress ${got ? 'is-done' : ''}`} aria-labelledby="summon-goal-title">
    <div className="flex items-center justify-between gap-3">
      <h2 id="summon-goal-title" className="flex items-center gap-1.5 font-display text-[15px] text-[var(--gold-100)]"><Gift className="size-4 text-[#ffcf5c]" aria-hidden />召唤达标奖励</h2>
      {got ? <span className="summon-progress-tag">已获得</span> : <span className="text-[12px] text-[var(--profile-muted)]">只有一次</span>}
    </div>
    <div className="summon-progress-prize">
      <p className="text-[12.5px] text-[var(--gold-200)]">累计召唤满 <strong className="num text-[var(--gold-100)]" data-no-i18n>{SUMMON_BONUS.thresholdUsdt.toLocaleString('en-US')}</strong> USDT，送</p>
      <p className="mt-1 flex items-center justify-center gap-1.5"><PeachValue cents={SUMMON_BONUS.peach * 100} size="xl" className="summon-progress-peach" /><span className="font-display text-base text-[var(--gold-100)]">{PREHEAT ? '体验蟠桃' : '蟠桃'}</span></p>
    </div>
    <div className="summon-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="累计进度"><span style={{ width: `${pct}%` }} /></div>
    <div className="mt-2 flex items-center justify-between gap-3 text-[12px]">
      <span className="text-[var(--profile-muted)]">已累计 <span className="num text-[var(--gold-100)]" data-no-i18n>{money(total)}</span> / <span className="num" data-no-i18n>{SUMMON_BONUS.thresholdUsdt.toLocaleString('en-US')}</span> USDT</span>
      {got ? <span className="text-[#6fdc98]"><span className="num" data-no-i18n>{dateTime(got.at)}</span> 已发放</span> : <span className="text-[var(--gold-200)]">还差 <span className="num" data-no-i18n>{money(Math.max(0, target - total))}</span> USDT</span>}
    </div>
    <p className="mt-2 text-[11.5px] leading-5 text-[var(--profile-muted)]">悟空进入洞府（完成支付、对方确认收款）后，它的修炼值才计入累计。</p>
  </section>
}
