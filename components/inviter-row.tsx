'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { PREVIEW_ONLY } from '@/lib/game-data'
import { demoAddress, isAddress, shortAddress } from '@/lib/wallet'
import { useProduct } from './product-provider'

/**
 * 我的邀请人：显示邀请我进来的那个人的钱包地址，点一下复制完整地址。
 * 地址由后端在用户凭邀请码进来时记下（inviterAddress）；预览页没有后端，放一个示例地址看样子。
 */
export function InviterRow() {
  const { state } = useProduct()
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  const saved = state?.inviterAddress
  const address = saved && isAddress(saved) ? saved : PREVIEW_ONLY ? demoAddress('inviter') : ''
  async function copy() {
    if (!address) return
    try { await navigator.clipboard.writeText(address); setFailed(false); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { setFailed(true) }
  }
  return <div className="profile-surface flex items-center justify-between gap-3 !py-3">
    <div className="min-w-0">
      <p className="text-[12px] text-[var(--profile-muted)]">我的邀请人</p>
      {address ? <p className={`mt-1 font-mono text-[13px] text-[var(--gold-100)] ${failed ? 'select-text break-all' : 'truncate'}`} title={address} data-no-i18n>{failed ? address : shortAddress(address)}</p> : <p className="mt-1 text-[13px] text-[var(--profile-muted)]">暂无邀请人</p>}
      {failed && <p className="mt-1 text-[12px] text-[#f0b49a]">没能自动复制，请长按上方地址手动复制。</p>}
    </div>
    {address && <button type="button" onClick={copy} aria-label="复制邀请人的完整钱包地址" className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--profile-border)] px-3 text-[12px] text-[var(--gold-200)]">{copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}<span role="status" aria-live="polite">{copied ? '已复制' : '复制地址'}</span></button>}
  </div>
}
