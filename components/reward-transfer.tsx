'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import { PEACH_NAME } from '@/lib/game-data'
import { REWARD_TRANSFER_FEE_PCT, rewardTransferFee } from '@/lib/product-state'
import { money } from '@/lib/cultivation-preview'
import { useProduct } from './product-provider'
import { ProfileAmount, ProfileButton } from './profile-ui'

const toCents = (value: string) => /^\d+(\.\d{1,2})?$/.test(value.trim()) ? Math.round(Number(value) * 100) : NaN

/**
 * 战绩划转：把战绩里还没划走的 USDT（传承盈利 + 同行奖励 + 部族奖励）转到乾坤袋。
 * 不用输支付密码；手续费是划转数量的 2%，从蟠桃余额扣，到账就是填的数量。
 */
export function RewardTransferDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  const router = useRouter()
  const { state, ready, act } = useProduct()
  const available = state?.rewardUsdt ?? 0
  const peach = state?.balance ?? 0
  const [amount, setAmount] = useState(() => available > 0 ? (available / 100).toFixed(2) : '')
  const [done, setDone] = useState(0)
  const cents = toCents(amount)
  const valid = Number.isFinite(cents) && cents > 0
  const fee = valid ? rewardTransferFee(cents) : 0
  const over = valid && cents > available
  const short = valid && !over && fee > peach

  function submit() {
    if (short) { onClose(); router.push('/me/wallet?mode=buy'); return }
    if (act({ type: 'reward-transfer', amountCents: cents })) setDone(cents)
  }

  return <dialog ref={ref} aria-label="划转到乾坤袋" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }} className="cultivation-dialog wallet-sheet">
    <button type="button" onClick={onClose} aria-label="关闭" className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    <h2 className="font-display text-base text-[var(--gold-100)]">划转到乾坤袋</h2>
    {done ? <div className="reward-done" role="status">
      <span className="reward-done-tick" aria-hidden>✓</span>
      <p>已划转 <strong>{money(done)} USDT</strong> 到乾坤袋</p>
      <ProfileButton size="large" onClick={onClose}>好的</ProfileButton>
    </div> : <>
      <div className="transfer-balance"><span>可划转</span><ProfileAmount cents={available} size="md" currency="usdt" /></div>
      <label htmlFor="reward-amount" className="asset-label">划转金额</label>
      <div className="asset-field"><input id="reward-amount" value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal" placeholder="0.00" className="num" /><span className="unit">USDT</span><button type="button" onClick={() => setAmount((available / 100).toFixed(2))}>全部</button></div>
      {over && <p role="alert" className="mt-2 text-xs text-[#f0a58a]">超过可划转数量。</p>}
      <dl className="reward-facts">
        <div><dt>手续费 {REWARD_TRANSFER_FEE_PCT}%</dt><dd>{money(fee)} {PEACH_NAME}</dd></div>
        <div><dt>到账</dt><dd className="text-[var(--gold-100)]">{money(valid && !over ? cents : 0)} USDT</dd></div>
      </dl>
      {short && <p role="alert" className="mt-2 text-xs text-[#f0a58a]">{PEACH_NAME}不够付手续费，先去买一点吧。</p>}
      <div className="mt-5"><ProfileButton size="large" disabled={!ready || !valid || over} onClick={submit}>{short ? `${PEACH_NAME}不足，去购买` : '确认划转'}</ProfileButton></div>
    </>}
  </dialog>
}
