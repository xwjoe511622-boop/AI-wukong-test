'use client'

import { useEffect, useRef } from 'react'
import { Ban } from 'lucide-react'
import { OVERDUE_BAN_HOURS, PREHEAT } from '@/lib/game-data'
import { dateTime } from '@/lib/cultivation-preview'
import { isBanned } from '@/lib/product-state'
import { PeachValue } from './peach-value'
import { useProduct } from './product-provider'

/** 剩余时间：按总小时数显示（可能超过 24 小时） */
const left = (ms: number) => { const t = Math.max(0, Math.floor(ms / 1000)); const two = (n: number) => String(n).padStart(2, '0'); return `${Math.floor(t / 3600)}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}` }
/** 账户封禁提示：第二次起逾期未支付，封禁 48 小时，期间不能修炼、不能发起新的召唤。不在封禁期就什么都不显示 */
export function BanNotice({ className = '' }: { className?: string }) {
  const { state, now } = useProduct()
  if (!isBanned(state, now)) return null
  const until = state!.bannedUntil!
  return <div role="alert" className={`ban-notice ${className}`}>
    <Ban className="mt-0.5 size-4 shrink-0" aria-hidden />
    <div className="min-w-0"><p className="font-semibold">账户封禁中 · {OVERDUE_BAN_HOURS} 小时</p><p className="mt-1">{`召唤成功后第 ${state!.overdueCount ?? 2} 次逾期未支付。封禁期内不能修炼，也不能发起新的召唤。`}</p><p className="mt-1">解除时间 <span className="num" data-no-i18n>{dateTime(until)}</span>（还剩 <span className="num" data-no-i18n>{left(until - now)}</span>）</p></div>
  </div>
}

/** 获得蟠桃奖励的弹窗：累计召唤奖励发下来后弹一次，点「收下」后不再弹 */
export function BonusDialog() {
  const { state, act } = useProduct()
  const bonus = state?.summonBonus?.pending ? state.summonBonus : null
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (!bonus) return; const node = ref.current; node?.showModal(); return () => node?.close() }, [bonus])
  if (!bonus) return null
  const close = () => act({ type: 'ack-bonus' })
  return <dialog ref={ref} aria-labelledby="bonus-title" onCancel={close} className="cultivation-dialog text-center">
    <p className="text-[12px] tracking-[.3em] text-[var(--gold-200)]">累计召唤奖励</p>
    <h2 id="bonus-title" className="mt-2 font-display text-2xl text-gold">获得蟠桃奖励</h2>
    <div className="lock-total"><p>额外奖励</p><PeachValue cents={bonus.cents} size="xl" className="lock-value" /></div>
    <p className="mt-4 text-sm leading-7 text-[var(--gold-100)]">你召唤的悟空修炼值累计已达 5,000 USDT，奖励已发到{PREHEAT ? '体验蟠桃' : '蟠桃'}余额。</p>
    <button autoFocus type="button" className="btn-gold mt-5 w-full text-sm" onClick={close}>收下</button>
  </dialog>
}
