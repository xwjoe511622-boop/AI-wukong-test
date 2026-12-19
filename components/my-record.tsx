'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ChevronRight, Share2 } from 'lucide-react'
import { netProfit, money } from '@/lib/cultivation-preview'
import { rankingPeriod } from '@/lib/ranking'
import { useProduct } from './product-provider'
import { RecordPoster } from './record-poster'
import { RewardTransferDialog } from './reward-transfer'
import { UsdtValue } from './peach-value'

/** 我的战绩：召唤总盈利（自己召唤的修炼盈利）和部族总奖励（同行奖励 + 部族奖励），都是 USDT，各看今日与累计 */
export function useRecord() {
  const { state, now } = useProduct()
  const todayStart = rankingPeriod(now, false).from
  const history = state?.history ?? []
  const rewards = state?.rewards ?? []
  const usdtTotal = history.reduce((sum, c) => sum + netProfit(c), 0)
  const usdtToday = history.filter(c => (c.claimedAt ?? c.finishedAt ?? 0) >= todayStart).reduce((sum, c) => sum + netProfit(c), 0)
  const peachTotal = rewards.reduce((sum, r) => sum + r.amountCents, 0)
  const peachToday = rewards.filter(r => Date.parse(r.createdAt) >= todayStart).reduce((sum, r) => sum + r.amountCents, 0)
  const pending = (state?.pendingRewards ?? []).reduce((sum, r) => sum + r.amountCents, 0)
  return { usdtTotal, usdtToday, peachTotal, peachToday, pending, handed: history.length }
}

export function MyRecord() {
  const { state } = useProduct()
  const r = useRecord()
  const [poster, setPoster] = useState(false)
  const [transfer, setTransfer] = useState(false)
  if (!state) return null
  return <section aria-labelledby="me-record">
    <div className="mb-2 flex items-center justify-between">
      <h2 id="me-record" className="profile-heading">我的战绩</h2>
      <button type="button" className="profile-inline-link inline-flex items-center gap-1" onClick={() => setPoster(true)}><Share2 className="size-3.5" aria-hidden />生成战绩海报</button>
    </div>
    <div className="record-card">
      <Link href="/house/history" className="record-half" aria-label="召唤总盈利，查看传承历史">
        <p className="record-label">召唤总盈利（USDT）<ChevronRight className="size-3.5" aria-hidden /></p>
        <p className="record-total"><UsdtValue cents={r.usdtTotal} size="lg" sign={r.usdtTotal > 0 ? '+' : undefined} /></p>
        <p className="record-today">今日已赚 <UsdtValue cents={r.usdtToday} size="xs" sign={r.usdtToday > 0 ? '+' : undefined} /></p>
      </Link>
      <Link href="/me/rewards" className="record-half" aria-label="部族总奖励，查看奖励明细">
        <p className="record-label">部族总奖励（USDT）<ChevronRight className="size-3.5" aria-hidden /></p>
        <p className="record-total"><UsdtValue cents={r.peachTotal} size="lg" sign={r.peachTotal > 0 ? '+' : undefined} /></p>
        <p className="record-today">今日已赚 <UsdtValue cents={r.peachToday} size="xs" sign={r.peachToday > 0 ? '+' : undefined} /></p>
        {r.pending > 0 && <p className="record-foot">部族奖励 {money(r.pending)} 待结算 · 18:00 到账</p>}
      </Link>
      {/* 可划转 = 战绩里还没划到乾坤袋的部分（召唤盈利 + 部族奖励），整行可点，弹框划转 */}
      <button type="button" className="record-transfer" onClick={() => setTransfer(true)} aria-label="可划转，点击划转到乾坤袋">
        <span className="record-label">可划转</span>
        <span className="flex items-center gap-1"><UsdtValue cents={state.rewardUsdt ?? 0} size="md" /><span className="record-transfer-go">划转<ChevronRight className="size-4" aria-hidden /></span></span>
      </button>
    </div>
    {transfer && <RewardTransferDialog onClose={() => setTransfer(false)} />}
    {poster && <RecordPoster record={r} reached={[...new Set([...state.contracts, ...state.history].map(c => c.stage))]} onClose={() => setPoster(false)} />}
  </section>
}
