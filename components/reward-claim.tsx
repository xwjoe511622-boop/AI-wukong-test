'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import { PEACH_NAME } from '@/lib/game-data'
import { REWARD_CLAIM_FEE_PCT, rewardClaimFee } from '@/lib/product-state'
import { money } from '@/lib/cultivation-preview'
import { useProduct } from './product-provider'
import { ProfileAmount, ProfileButton } from './profile-ui'

/** 「领取」按钮：放在奖励页「累计总奖励」右边。没有待领取时变灰，写「暂无可领取」 */
export function RewardClaimButton() {
  const { state, ready } = useProduct()
  const [open, setOpen] = useState(false)
  const amount = state?.rewardUsdt ?? 0
  return <>
    <ProfileButton size="small" disabled={!ready || amount <= 0} onClick={() => setOpen(true)}>{amount > 0 ? '领取' : '暂无可领取'}</ProfileButton>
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
  const amount = state?.rewardUsdt ?? 0
  const fee = rewardClaimFee(amount)
  const short = fee > (state?.balance ?? 0)
  function submit() {
    if (short) { onClose(); router.push('/me/wallet?mode=buy'); return }
    const got = amount
    if (act({ type: 'reward-claim' })) setDone(got)
  }
  return <dialog ref={ref} aria-label="领取团队奖励" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }} className="cultivation-dialog wallet-sheet">
    <button type="button" onClick={onClose} aria-label="关闭" className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    <h2 className="font-display text-base text-[var(--gold-100)]">领取团队奖励</h2>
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
      <div className="mt-5"><ProfileButton size="large" disabled={!ready || amount <= 0} onClick={submit}>{short ? `${PEACH_NAME}不足，去购买` : '确认领取'}</ProfileButton></div>
    </>}
  </dialog>
}
