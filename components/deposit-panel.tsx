'use client'

import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { AlertTriangle, Check, Loader2 } from 'lucide-react'
import { CUSTODY_LIVE, DEPOSIT_CHAIN, DEPOSIT_CONFIRMATIONS, DEPOSIT_MIN_CENTS, depositAddressFor } from '@/lib/deposit'
import { money } from '@/lib/cultivation-preview'
import { PREHEAT } from '@/lib/game-data'
import { useProduct } from './product-provider'
import { CopyIcon } from './copy-icon'
import { ProfileButton } from './profile-ui'

const toCents = (value: string) => /^\d+(\.\d{1,2})?$/.test(value.trim()) ? Math.round(Number(value) * 100) : NaN
type Pending = { id: string; cents: number; blocks: number }

/**
 * 充值：显示个人专属充值地址（第三方托管钱包生成，和账户一一绑定）。
 * 用户复制地址，从任何钱包或交易所转 BSC 网络的 USDT 进来，等足区块确认后自动入账，不需要在 DApp 里授权钱包。
 * 托管接口接入前：地址是演示地址，到账用「模拟到账」演示。
 */
export function DepositPanel() {
  const { state, act } = useProduct()
  const address = depositAddressFor(state?.playerId ?? '')
  const [qr, setQr] = useState('')
  const [amount, setAmount] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => {
    if (!address) return
    QRCode.toDataURL(address, { margin: 1, width: 360, color: { dark: '#1a1206', light: '#f6e7c1' } }).then(setQr).catch(() => setQr(''))
  }, [address])
  useEffect(() => () => { if (timer.current) clearInterval(timer.current) }, [])
  const cents = toCents(amount)
  const tooSmall = Number.isFinite(cents) && cents > 0 && cents < DEPOSIT_MIN_CENTS
  const deposits = (state?.records ?? []).filter(r => r.kind === 'deposit').slice(0, 5)

  /** 演示：模拟一笔转账到达专属地址，区块确认数从 0 数到 15 后入账 */
  function simulate() {
    if (!Number.isFinite(cents) || cents < DEPOSIT_MIN_CENTS || pending) return
    const id = `demo-${Date.now().toString(36)}`
    setPending({ id, cents, blocks: 0 }); setAmount('')
    timer.current = setInterval(() => setPending(p => {
      if (!p) return p
      if (p.blocks + 1 >= DEPOSIT_CONFIRMATIONS) {
        if (timer.current) clearInterval(timer.current)
        act({ type: 'deposit', amountCents: p.cents, txHash: p.id })
        return null
      }
      return { ...p, blocks: p.blocks + 1 }
    }), 180)
  }

  return <div role="tabpanel">
    <h2 className="font-display text-base text-[var(--gold-100)]">充值 USDT</h2>
    <p className="mt-1 text-xs leading-6 text-[var(--profile-muted)]">这是你的<strong className="text-[var(--gold-200)]">专属充值地址</strong>，和你的账户绑定。复制地址后，从任何钱包或交易所把 USDT 转进来即可，不需要在这里授权钱包。</p>

    <div className="deposit-address">
      {qr ? <img src={qr} alt="专属充值地址二维码" width={150} height={150} /> : <span className="deposit-qr-empty" aria-hidden />}
      <p className="mt-3 text-[12px] text-[var(--profile-muted)]">专属充值地址 · {DEPOSIT_CHAIN.short}（{DEPOSIT_CHAIN.standard}）</p>
      <p className="deposit-address-text"><span className="select-all break-all font-mono" data-no-i18n>{address || '—'}</span>{address && <CopyIcon value={address} label="充值地址" />}</p>
      {!CUSTODY_LIVE && <p className="mt-1 text-[11px] text-[var(--profile-muted)]">体验版演示地址，请勿真的转账。</p>}
    </div>

    <div role="note" className="deposit-warn"><AlertTriangle className="size-4 shrink-0" aria-hidden /><p><strong>只支持 BSC（BEP-20）网络的 USDT。</strong>用其他网络（如 TRC-20、ERC-20）或转入其他币种，资产将无法找回。</p></div>

    <ul className="deposit-rules">
      <li><span>最低充值</span><strong>{money(DEPOSIT_MIN_CENTS)} USDT</strong><em>低于此数不入账</em></li>
      <li><span>到账时间</span><strong>{DEPOSIT_CONFIRMATIONS} 个区块确认</strong><em>约 1 分钟，自动入账</em></li>
      {PREHEAT && <li><span>到账资产</span><strong>USDT</strong><em>真实 USDT，和体验 USDT 分开显示</em></li>}
    </ul>

    {!CUSTODY_LIVE && <div className="deposit-demo">
      <p className="text-[12px] text-[var(--gold-200)]">演示：模拟一笔转账到达</p>
      <div className="asset-field !mt-2"><input aria-label="模拟到账数量" value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal" placeholder={`最低 ${money(DEPOSIT_MIN_CENTS)}`} className="num" disabled={!!pending} /><span className="unit">USDT</span></div>
      {tooSmall && <p role="alert" className="mt-2 text-xs text-[#f0a58a]">低于最低充值 {money(DEPOSIT_MIN_CENTS)} USDT，不入账。</p>}
      <div className="mt-3"><ProfileButton secondary disabled={!Number.isFinite(cents) || cents < DEPOSIT_MIN_CENTS || !!pending} onClick={simulate}>模拟到账</ProfileButton></div>
    </div>}

    <h3 className="mt-5 text-sm text-[var(--gold-100)]">最近充值</h3>
    <ul className="deposit-list">
      {pending && <li><span className="num" data-no-i18n>{money(pending.cents)} USDT</span><em className="is-pending"><Loader2 className="size-3.5 animate-spin" aria-hidden />确认中 {pending.blocks}/{DEPOSIT_CONFIRMATIONS}</em></li>}
      {deposits.map(r => <li key={r.id}><span className="num" data-no-i18n>{money(r.amountCents)} USDT</span><em><Check className="size-3.5" aria-hidden />已到账</em><small className="num" data-no-i18n>{new Date(r.createdAt).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></li>)}
      {!pending && !deposits.length && <li className="is-empty">还没有充值记录</li>}
    </ul>
  </div>
}
