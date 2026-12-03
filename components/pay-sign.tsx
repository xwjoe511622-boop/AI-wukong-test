'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Fingerprint, Loader2, Wallet } from 'lucide-react'
import { money } from '@/lib/cultivation-preview'
import { loadSession, signPayment, WalletError } from '@/lib/wallet-client'
import { uidOf } from '@/lib/wallet'
import { UserName } from './user-name'
import { ProfileButton } from './profile-ui'

type Phase = 'confirm' | 'signing' | 'paid'

/**
 * 支付：先请钱包签名授权（弹出的是钱包自己的窗口，用户在钱包里输密码或指纹），签完才扣款。
 * 扣款后播放：金光一闪 → 数字从 0 滚到已支付金额 → 绿色的勾。
 * 演示地址没有真钱包：模拟「等待钱包签名」约 1.6 秒后视为签名完成。
 */
export function PaySign({ amountCents, payee, payeeName, tradeId, onPay, onClose }: { amountCents: number; payee: string; payeeName?: string; tradeId: string; onPay: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [phase, setPhase] = useState<Phase>('confirm')
  const [error, setError] = useState('')
  const [shown, setShown] = useState(0)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  useEffect(() => {
    if (phase !== 'paid') return
    const start = performance.now(); let raf = 0
    const step = (t: number) => { const k = Math.min(1, (t - start - 350) / 1100); setShown(k <= 0 ? 0 : Math.round(amountCents * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf)
  }, [phase, amountCents])
  async function sign() {
    setError(''); setPhase('signing')
    const session = loadSession()
    try {
      if (!session || session.demo) await new Promise(r => setTimeout(r, 1600))
      else await signPayment(session.address, { amount: money(amountCents), payee: uidOf(payee), tradeId })
      onPay(); setPhase('paid')
    } catch (e) {
      setError(e instanceof WalletError ? e.message : '钱包签名失败，请重试。'); setPhase('confirm')
    }
  }
  const demo = !loadSession() || loadSession()?.demo
  return <dialog ref={ref} aria-labelledby="pay-sign-title" onCancel={e => { if (phase === 'signing') e.preventDefault(); else onClose() }} className="cultivation-dialog pay-sign">
    {phase !== 'paid' ? <>
      <h2 id="pay-sign-title" className="flex items-center gap-2 font-display text-xl text-gold"><Wallet className="size-5" aria-hidden />钱包授权支付</h2>
      <dl className="pay-sign-facts mt-4">
        <div><dt>支付金额</dt><dd className="font-display text-2xl text-[var(--gold-100)]">{money(amountCents)} <small>USDT</small></dd></div>
        <div><dt>收款方</dt><dd><UserName address={payee} nickname={payeeName} /> <span className="font-mono text-[12px] text-[var(--profile-muted)]" data-no-i18n>UID {uidOf(payee)}</span></dd></div>
        <div><dt>扣款方式</dt><dd>从你的 USDT 余额扣除，平台内结算</dd></div>
      </dl>
      {phase === 'signing'
        ? <div className="pay-sign-wait mt-5" role="status"><Loader2 className="size-6 animate-spin text-[var(--gold-200)]" aria-hidden /><p>{demo ? '等待钱包签名…（演示）' : '请在钱包中确认签名'}</p><p className="text-[12px] text-[var(--profile-muted)]">在钱包里输入密码或用指纹确认</p></div>
        : <>
          <p className="mt-4 flex items-start gap-2 text-[12px] leading-5 text-[var(--profile-muted)]"><Fingerprint className="mt-0.5 size-4 shrink-0 text-[var(--gold-300)]" aria-hidden />点下面的按钮后，钱包会弹出签名授权，在钱包里输入密码或用指纹确认即可。本页面不会向你索要钱包密码。</p>
          {error && <p role="alert" className="mt-3 text-[12px] text-[#f0a58a]">{error}</p>}
          <div className="mt-4 grid grid-cols-2 gap-2"><ProfileButton secondary onClick={onClose}>取消</ProfileButton><ProfileButton onClick={sign}>钱包签名并支付</ProfileButton></div>
        </>}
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
