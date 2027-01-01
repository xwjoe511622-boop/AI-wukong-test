'use client'

import { PeachValue } from './peach-value'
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
import Link from 'next/link'
import { TriangleAlert } from 'lucide-react'
import { invalidReasons } from '@/lib/valid-user'
import { INVALID_REASON, reasonHref } from '@/lib/home'
import { PeachIcon } from './peach'
import { claimGasTotal, teamRewardParts } from '@/lib/profile-rules'

/**
 * 奖励页顶部：一张「待领取」卡，两行各自领取——团队奖励（领取收 2% 蟠桃 Gas）、部族购桃奖励（免手续费）。
 * 下面一行是今天待结算的合计；不是有效用户时提醒当天奖励会失效。
 */
export function RewardClaimCard() {
  const { state, ready, act } = useProduct()
  const team = state?.rewardUsdt ?? 0
  const buy = state?.buyRewardUsdt ?? 0
  const buyClaimedBefore = (state?.records ?? []).some(x => x.kind === 'buy_reward_claim')
  const parts = teamRewardParts(state?.records ?? [], team)
  const gas = claimGasTotal(state?.records ?? [])
  return <section className="profile-surface" aria-label="待领取">
    <p className="mb-1 text-xs text-[var(--profile-muted)]">待领取</p>
    <div className="claim-row">
      <div className="min-w-0 flex-1">
        <p className="claim-row-name">团队奖励<span className="claim-tag is-gas">Gas {REWARD_CLAIM_FEE_PCT}%</span></p>
        <ProfileAmount cents={team} size="md" currency="usdt" />
        {team > 0 && <p className="claim-row-sub">同行 {money(parts.companion)} · 部族 {money(parts.tribe)} USDT</p>}
      </div>
      <div className="shrink-0"><RewardClaimButton /></div>
    </div>
    <div className="claim-row">
      <div className="min-w-0 flex-1">
        <p className="claim-row-name">部族购桃奖励<span className="claim-tag is-free">免手续费</span></p>
        <ProfileAmount cents={buy} size="md" currency="usdt" />
      </div>
      <div className="shrink-0"><ProfileButton size="small" disabled={!ready || buy <= 0} onClick={() => act({ type: 'buy-reward-claim' })}>{buy > 0 ? '领取' : buyClaimedBefore ? '已领取' : '暂无'}</ProfileButton></div>
    </div>
    {gas > 0 && <p className="claim-gas-total"><span>累计领取 Gas</span><PeachValue cents={gas} size="xs" muted /></p>}
    <PendingLine />
  </section>
}

/** 「领取」按钮：在待领取右边。领完后变灰写「已领取」；从没领过也没得领时写「暂无可领取」 */
export function RewardClaimButton() {
  const { state, ready } = useProduct()
  const [open, setOpen] = useState(false)
  const amount = state?.rewardUsdt ?? 0
  const claimedBefore = (state?.records ?? []).some(x => x.kind === 'reward_claim')
  return <>
    <ProfileButton size="small" disabled={!ready || amount <= 0} onClick={() => setOpen(true)}>{amount > 0 ? '领取' : claimedBefore ? '已领取' : '暂无'}</ProfileButton>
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
  const parts = teamRewardParts(state?.records ?? [], amount)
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
  return <dialog ref={ref} aria-label="领取团队奖励" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }} className={`cultivation-dialog wallet-sheet ${done ? 'is-hidden-under-burst' : ''}`}>
    <button type="button" onClick={onClose} aria-label="关闭" className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    <h2 className="font-display text-base text-[var(--gold-100)]">领取团队奖励</h2>
    {burst && <IncomeBurst cents={done} title="领取成功" costCents={paid} onDone={onClose} />}
    {done ? null : <>
      <div className="transfer-balance"><span>本次领取</span><ProfileAmount cents={amount} size="md" currency="usdt" /></div>
      <dl className="reward-facts">
        <div><dt>同行奖励</dt><dd>{money(parts.companion)} USDT</dd></div>
        <div><dt>部族奖励</dt><dd>{money(parts.tribe)} USDT</dd></div>
        <div><dt>Gas {REWARD_CLAIM_FEE_PCT}%</dt><dd><PeachValue cents={fee} size="xs" muted /></dd></div>
      </dl>
      {short && <p role="alert" className="mt-2 text-xs text-[#f0a58a]">{PEACH_NAME}不够付 Gas：需要 <PeachValue cents={fee} size="xs" muted />，你现在有 <PeachValue cents={state?.balance ?? 0} size="xs" muted />。先去买一点吧。</p>}
      <div className="mt-5"><ProfileButton size="large" disabled={!ready || amount <= 0 || loading} onClick={submit}>{loading ? <span className="inline-flex items-center gap-1.5"><span className="claim-spinner" aria-hidden />领取中</span> : short ? `${PEACH_NAME}不足，去购买` : '确认领取'}</ProfileButton></div>
    </>}
  </dialog>
}

/**
 * 待领取下面那一行：今天还有待结算的团队奖励时才出现，按现在是不是有效用户说三种话。
 * 18:00 结算那一刻是有效用户才发进待领取；不是的话当天的团队奖励不发放。
 */
function PendingLine() {
  const { state, now } = useProduct()
  const pending = [...(state?.pendingRewards ?? []), ...(state?.pendingBuyRewards ?? [])].reduce((sum, r) => sum + r.amountCents, 0)
  if (!state || pending <= 0) return null
  const reasons = invalidReasons(state.entries, state.contracts, now, state.trades)
  if (!reasons.length) return <p className="reward-pending">今日待结算 {money(pending)} · 18:00 结算</p>
  const first = reasons[0]
  return <div className="reward-pending is-warn">
    <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
    <span className="min-w-0 flex-1">你目前不是有效用户（{reasons.map(r => INVALID_REASON[r].title).join('、')}），18:00 结算时仍不是，当天奖励将按规则失效。{INVALID_REASON[first].sub}。</span>
    <Link href={reasonHref(first, state, now)} className="reward-pending-go">{INVALID_REASON[first].cta}</Link>
  </div>
}
