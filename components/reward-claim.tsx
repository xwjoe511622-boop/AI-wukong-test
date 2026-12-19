'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import { PEACH_NAME } from '@/lib/game-data'
import { REWARD_CLAIM_FEE_PCT, rewardClaimFee } from '@/lib/product-state'
import { money } from '@/lib/cultivation-preview'
import { useProduct } from './product-provider'
import { ProfileAmount, ProfileButton } from './profile-ui'
import { useRecord } from './my-record'
import { IncomeBurst } from './income-burst'
import { PeachIcon } from './peach'

/**
 * 奖励页顶部卡片：待领取（大字，右边是领取按钮）；下面一行小字是记录：累计总奖励 · 已领取。
 * 累计总奖励不会因为领取变少；待领取领完变 0。
 */
export function RewardClaimCard() {
  const { state } = useProduct()
  const r = useRecord()
  const pending = state?.rewardUsdt ?? 0
  const claimed = (state?.records ?? []).filter(x => x.kind === 'reward_claim').reduce((sum, x) => sum + x.amountCents, 0)
  const gasUsed = -(state?.records ?? []).filter(x => x.kind === 'claim_fee').reduce((sum, x) => sum + x.amountCents, 0)
  return <section className="profile-surface" aria-label="团队奖励">
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0"><p className="mb-2 text-xs text-[var(--profile-muted)]">待领取</p><ProfileAmount cents={pending} size="lg" currency="usdt" /></div>
      <div className="shrink-0"><RewardClaimButton /></div>
    </div>
    <p className="reward-record-line"><span>累计总奖励 <strong>{money(r.peachTotal)}</strong></span><span aria-hidden>·</span><span>已领取 <strong>{money(claimed)}</strong></span></p>
    {/* 领取时一共扣了多少蟠桃作 Gas */}
    <p className="reward-gas-line"><span>已消耗蟠桃<small>（按领取金额的 {REWARD_CLAIM_FEE_PCT}% 扣取）</small></span><strong className="num">{money(gasUsed)} <PeachIcon size={14} /></strong></p>
  </section>
}

/** 「领取」按钮：在待领取右边。领完后变灰写「已领取」；从没领过也没得领时写「暂无可领取」 */
export function RewardClaimButton() {
  const { state, ready } = useProduct()
  const [open, setOpen] = useState(false)
  const amount = state?.rewardUsdt ?? 0
  const claimedBefore = (state?.records ?? []).some(x => x.kind === 'reward_claim')
  return <>
    <ProfileButton size="small" disabled={!ready || amount <= 0} onClick={() => setOpen(true)}>{amount > 0 ? '领取' : claimedBefore ? '已领取' : '暂无可领取'}</ProfileButton>
    {open && <RewardClaimDialog onClose={() => setOpen(false)} />}
  </>
}

/** 领取弹框：一次领完同行和部族的全部待领取奖励，Gas 是领取金额的 2%，只用蟠桃付，不扣 USDT */
function RewardClaimDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  const router = useRouter()
  const { state, ready, act } = useProduct()
  const [done, setDone] = useState(0)
  const [burst, setBurst] = useState(false)
  const [loading, setLoading] = useState(false)
  const [paid, setPaid] = useState(0)
  const amount = state?.rewardUsdt ?? 0
  const fee = rewardClaimFee(amount)
  const short = fee > (state?.balance ?? 0)
  // 点确认：按钮先转「领取中」一小会儿，再播到账动画；动画结束直接关掉弹框，回到奖励页
  function submit() {
    if (short) { onClose(); router.push('/me/wallet?mode=buy'); return }
    const got = amount, cost = fee
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      if (act({ type: 'reward-claim' })) { setDone(got); setPaid(cost); setBurst(true) }
    }, 700)
  }
  return <dialog ref={ref} aria-label="领取团队奖励" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }} className="cultivation-dialog wallet-sheet">
    <button type="button" onClick={onClose} aria-label="关闭" className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    <h2 className="font-display text-base text-[var(--gold-100)]">领取团队奖励</h2>
    {burst && <IncomeBurst cents={done} title="领取成功" costCents={paid} onDone={onClose} />}
    {done ? <div className="reward-done" role="status">
      <span className="reward-done-tick" aria-hidden>✓</span>
      <p>已领取 <strong>{money(done)} USDT</strong> 到乾坤袋</p>
      <ProfileButton size="large" onClick={onClose}>好的</ProfileButton>
    </div> : <>
      <div className="transfer-balance"><span>本次领取</span><ProfileAmount cents={amount} size="md" currency="usdt" /></div>
      <p className="mt-1 text-xs text-[var(--profile-muted)]">同行奖励和部族奖励一次全部领取，领取后进入乾坤袋。</p>
      <dl className="reward-facts">
        <div><dt>Gas {REWARD_CLAIM_FEE_PCT}%</dt><dd>{money(fee)} {PEACH_NAME}</dd></div>
        <div><dt>到账</dt><dd className="text-[var(--gold-100)]">{money(amount)} USDT</dd></div>
      </dl>
      {short && <p role="alert" className="mt-2 text-xs text-[#f0a58a]">{PEACH_NAME}不够付 Gas：需要 {money(fee)}，你现在有 {money(state?.balance ?? 0)}。先去买一点吧。</p>}
      <div className="mt-5"><ProfileButton size="large" disabled={!ready || amount <= 0 || loading} onClick={submit}>{loading ? <span className="inline-flex items-center gap-1.5"><span className="claim-spinner" aria-hidden />领取中</span> : short ? `${PEACH_NAME}不足，去购买` : '确认领取'}</ProfileButton></div>
    </>}
  </dialog>
}
