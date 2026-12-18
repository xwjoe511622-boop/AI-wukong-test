'use client'

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { CopyIcon } from './copy-icon'
import type { SupportAgent } from '@/lib/support-agents'

const APP = { debox: 'DeBox', qq: 'QQ' } as const

/** 客服的名片码（DeBox 或 QQ）：放大显示，方便另一台手机扫，或截图保存；QQ 另外显示 QQ 号，可复制后搜索添加 */
export function AgentQr({ agent, en, onClose }: { agent: SupportAgent; en: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  return <dialog ref={ref} aria-label={en ? `${agent.name} QR code` : `${agent.name} 的二维码`} onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }} className="cultivation-dialog support-qr-dialog support-dialog">
    <button type="button" onClick={onClose} aria-label={en ? 'Close' : '关闭'} className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    {/* 弹窗顶部：头像 + 编号 */}
    <div className="mb-3 flex items-center justify-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={agent.avatar} alt="" width={48} height={48} className="size-12 rounded-xl object-cover" />
      <p className="font-display text-[17px] text-[var(--gold-100)]">{en ? agent.name.replace(/客服 (\d+) 号/, 'Support #$1') : agent.name}</p>
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={agent.qr} alt={en ? `${agent.name} ${APP[agent.app]} QR code` : `${agent.name} 的 ${APP[agent.app]} 二维码`} className="support-qr-img" />
    {agent.account && <p className="mt-3 flex items-center justify-center gap-1.5 text-[14px] text-[var(--gold-100)]" data-no-i18n>{APP[agent.app]} 号 <span className="font-mono">{agent.account}</span><CopyIcon value={agent.account} label={`${APP[agent.app]} 号`} /></p>}
    <p className="mt-3 text-center text-[12px] leading-5 text-[var(--profile-muted)]">{en ? `Scan with ${APP[agent.app]}, or long-press to save. Support never asks for your seed phrase, private key or PIN.` : `用 ${APP[agent.app]} 扫一扫加好友，也可以长按保存图片。客服不会索要助记词、私钥或支付密码。`}</p>
    <a href={agent.url} target="_blank" rel="noopener noreferrer" className="btn-gold profile-button mt-3 inline-flex w-full items-center justify-center">{en ? `Open ${APP[agent.app]}` : agent.app === 'qq' ? '去 QQ 添加' : '去 DeBox 联系'}</a>
  </dialog>
}
