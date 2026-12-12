'use client'

import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { money } from '@/lib/cultivation-preview'
import { shortAddress, uidOf } from '@/lib/wallet'
import { UserName } from './user-name'
import { PinConfirmBody } from './pay-pin'
import { useProduct } from './product-provider'

type Phase = 'confirm' | 'paid'

/**
 * 支付：弹出确认框，核对金额和收款方，输入 6 位支付密码后扣款（不再唤起钱包授权）。
 * 还没设置支付密码的，先在弹框里设置。
 * 扣款后播放：金光一闪 → 数字从 0 滚到已支付金额 → 绿色的勾。
 */
export function PaySign({ amountCents, payee, payeeName, tradeId, onPay, onClose }: { amountCents: number; payee: string; payeeName?: string; tradeId: string; onPay: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { state } = useProduct()
  const [phase, setPhase] = useState<Phase>('confirm')
  const [shown, setShown] = useState(0)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  useEffect(() => {
    if (phase !== 'paid') return
    const start = performance.now(); let raf = 0
    const step = (t: number) => { const k = Math.min(1, (t - start - 350) / 1100); setShown(k <= 0 ? 0 : Math.round(amountCents * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf)
  }, [phase, amountCents])
  void tradeId
  return <dialog ref={ref} aria-label="确认支付" onCancel={onClose} className="cultivation-dialog pay-sign">
    {phase !== 'paid' ? <>
      <PinConfirmBody player={state?.playerId ?? ''} title="确认支付" onConfirm={() => { onPay(); setPhase('paid') }} onCancel={onClose} busyText="支付中…">
        <dl className="pay-sign-facts">
          {/* 支付金额放在最上面居中、放大，用户先看清付多少钱，再核对付给谁 */}
          <div className="pay-sign-amount"><dt>支付金额</dt><dd><span className="pay-sign-amount-num" data-no-i18n>{money(amountCents)}</span><small>USDT</small></dd></div>
          {/* 收款方：标题单独一行，下面三行分别标明用户名、UID、地址 */}
          <div className="!flex-col !items-start gap-1.5"><dt>收款方</dt><dd className="flex w-full flex-col items-start gap-1 text-left text-[13px] leading-5">
            <span className="flex flex-wrap items-baseline gap-x-1"><span className="text-[var(--profile-muted)]">用户名：</span><UserName address={payee} nickname={payeeName} /></span>
            <span><span className="text-[var(--profile-muted)]">UID：</span><span className="font-mono" data-no-i18n>{uidOf(payee)}</span></span>
            <span><span className="text-[var(--profile-muted)]">地址：</span><span className="font-mono" title={payee} data-no-i18n>{shortAddress(payee)}</span></span>
          </dd></div>
        </dl>
      </PinConfirmBody>
    </> : <div className="pay-done" role="status">
      <div className="pay-done-flash" aria-hidden />
      <div className="pay-done-check" aria-hidden><Check className="size-9" strokeWidth={3} /></div>
      <p className="mt-4 text-sm text-[var(--gold-200)]">已支付</p>
      <p className="font-display text-4xl text-[var(--gold-100)] tabular-nums" data-no-i18n>{money(shown)} <small className="text-base">USDT</small></p>
      <p className="mt-3 text-[12px] leading-5 text-[var(--profile-muted)]">已通知传承人核实到账，确认后悟空自动进入洞府。</p>
      <button autoFocus type="button" className="btn-gold mt-5 w-full text-sm" onClick={onClose}>好的</button>
    </div>}
  </dialog>
}
