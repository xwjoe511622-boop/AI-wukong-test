'use client'

import { Gift } from 'lucide-react'
import { PREHEAT, SUMMON_BONUS } from '@/lib/game-data'
import { money } from '@/lib/cultivation-preview'
import { summonedTotal } from '@/lib/product-state'
import { PeachValue } from './peach-value'
import { useProduct } from './product-provider'

/**
 * 累计召唤奖励的进度：召唤到手（悟空进了洞府）的修炼值累计满 5,000 USDT，额外得 500 蟠桃，只送一次。
 * 没达成时显示还差多少，达成后显示已获得
 */
export function SummonProgress() {
  const { state } = useProduct()
  if (!state) return null
  const target = SUMMON_BONUS.thresholdUsdt * 100
  const total = summonedTotal(state)
  const got = state.summonBonus
  const pct = got ? 100 : Math.min(100, Math.floor(total / target * 1000) / 10)
  return <section className={`summon-progress ${got ? 'is-done' : ''}`} aria-label="累计召唤奖励">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0"><p className="flex items-center gap-1.5 font-display text-[15px] text-[var(--gold-100)]"><Gift className="size-4 text-[#ffcf5c]" aria-hidden />累计召唤奖励</p><p className="mt-1 text-[12px] leading-5 text-[var(--profile-muted)]">召唤到手的悟空修炼值累计满 {SUMMON_BONUS.thresholdUsdt.toLocaleString('en-US')} USDT，额外奖励</p></div>
      <PeachValue cents={SUMMON_BONUS.peach * 100} size="md" />
    </div>
    <div className="summon-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="累计进度"><span style={{ width: `${pct}%` }} /></div>
    <div className="mt-2 flex items-center justify-between gap-3 text-[12px]">
      <span className="num text-[var(--gold-100)]" data-no-i18n>{money(total)} / {SUMMON_BONUS.thresholdUsdt.toLocaleString('en-US')} USDT</span>
      {got ? <span className="summon-progress-tag">已获得{PREHEAT ? '（体验蟠桃）' : ''}</span> : <span className="text-[var(--gold-200)]">还差 <span className="num" data-no-i18n>{money(Math.max(0, target - total))}</span> USDT</span>}
    </div>
  </section>
}
