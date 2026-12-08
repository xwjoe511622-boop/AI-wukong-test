'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { AlertTriangle } from 'lucide-react'
import { AssetStatusChip } from './asset-status'
import { CUSTODY_LIVE, DEPOSIT_CHAIN, DEPOSIT_CONFIRMATIONS, DEPOSIT_MIN_CENTS, depositAddressFor } from '@/lib/deposit'
import { money } from '@/lib/cultivation-preview'
import { useProduct } from './product-provider'
import { CopyIcon } from './copy-icon'


/**
 * 充值：显示个人专属充值地址（第三方托管钱包生成，和账户一一绑定）。
 * 用户复制地址，从任何钱包或交易所转 BSC 网络的 USDT 进来，等足区块确认后自动入账，不需要在 DApp 里授权钱包。
 * 托管接口接入前：地址和二维码先空着，显示「暂未开放」。
 */
export function DepositPanel() {
  const { state } = useProduct()
  // 托管接口接入前不显示地址和二维码（先空着）
  const address = CUSTODY_LIVE ? depositAddressFor(state?.playerId ?? '') : ''
  const [qr, setQr] = useState('')
  useEffect(() => {
    if (!address) return
    QRCode.toDataURL(address, { margin: 1, width: 360, color: { dark: '#1a1206', light: '#f6e7c1' } }).then(setQr).catch(() => setQr(''))
  }, [address])
  const deposits = (state?.records ?? []).filter(r => r.kind === 'deposit').slice(0, 5)

  return <div role="tabpanel">
    <h2 className="font-display text-base text-[var(--gold-100)]">充值 USDT</h2>
    <p className="mt-1 text-xs leading-6 text-[var(--profile-muted)]">这是你的<strong className="text-[var(--gold-200)]">专属充值地址</strong>，和你的账户绑定。复制地址后，从任何钱包或交易所把 USDT 转进来即可，不需要在这里授权钱包。</p>

    <div className="deposit-address">
      {qr ? <img src={qr} alt="专属充值地址二维码" width={150} height={150} /> : <span className="deposit-qr-empty" aria-hidden />}
      <p className="mt-3 text-[12px] text-[var(--profile-muted)]">专属充值地址 · {DEPOSIT_CHAIN.short}（{DEPOSIT_CHAIN.standard}）</p>
      {address
        ? <p className="deposit-address-text"><span className="select-all break-all font-mono" data-no-i18n>{address}</span><CopyIcon value={address} label="充值地址" /></p>
        : <p className="mt-2 text-[13px] text-[var(--profile-muted)]">暂未开放</p>}
    </div>

    <div role="note" className="deposit-warn"><AlertTriangle className="size-4 shrink-0" aria-hidden /><p><strong>只支持 BSC（BEP-20）网络的 USDT。</strong>用其他网络（如 TRC-20、ERC-20）或转入其他币种，资产将无法找回。</p></div>

    <ul className="deposit-rules">
      <li><span>最低充值</span><strong>{money(DEPOSIT_MIN_CENTS)} USDT</strong><em>低于此数不入账</em></li>
      <li><span>到账时间</span><strong>{DEPOSIT_CONFIRMATIONS} 个区块确认</strong><em>约 1 分钟，自动入账</em></li>
      <li><span>充值币种</span><strong>USDT</strong><em>只接收真实 USDT</em></li>
      <li><span>到账提醒</span><strong>站内通知</strong><em>检测到转账、到账都会提醒你</em></li>
    </ul>

    <h3 className="mt-5 text-sm text-[var(--gold-100)]">最近充值</h3>
    <ul className="deposit-list">
      {deposits.map(r => <li key={r.id}><span className="num" data-no-i18n>{money(r.amountCents)} USDT</span><AssetStatusChip record={r.status ? r : { ...r, status: 'credited' }} /><small className="num" data-no-i18n>{new Date(r.createdAt).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></li>)}
      {!deposits.length && <li className="is-empty">还没有充值记录</li>}
    </ul>
  </div>
}
