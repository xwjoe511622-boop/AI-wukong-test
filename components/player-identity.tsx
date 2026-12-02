'use client'

import { Avatar } from './avatar'
import Link from 'next/link'
import { useState } from 'react'
import { Copy, PencilLine, Settings2 } from 'lucide-react'
import { shortAddress, uidOf } from '@/lib/wallet'

/** tier：部族等级名（如「部族 Ⅱ 阶」）；null 表示还没入阶；不传则不显示。只是标识，不能点 */
/** name：用户自己起的名字，没有就显示「悟空召唤者」；onRename：有的话名字旁边出现「修改用户名」 */
export function PlayerIdentity({ playerId, settingsHref, avatar, tier, name, onRename }: { playerId?: string | null; settingsHref?: string; avatar?: string; tier?: string | null; name?: string; onRename?: () => void }) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')

  async function copyUid() {
    if (!playerId) return
    try {
      await navigator.clipboard.writeText(playerId)
      setCopyStatus('完整钱包地址已复制')
    } catch {
      setCopyStatus('复制受限，请在设置中长按地址复制')
    }
  }

  return (
    <div className="pt-[env(safe-area-inset-top)]">
      <header className="flex min-h-16 items-center gap-2.5">
        {settingsHref ? <Link href={settingsHref} aria-label="设置头像" className="shrink-0"><Avatar src={avatar} size={52} /></Link> : <Avatar src={avatar} size={60} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className="max-w-full truncate font-display text-lg font-bold tracking-wide text-gold" {...(name ? { 'data-no-i18n': true } : {})}>{name || '悟空召唤者'}</h2>
            {onRename && <button type="button" onClick={onRename} aria-label="修改用户名" title="修改用户名" className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[var(--profile-border)] text-[var(--gold-300)]"><PencilLine className="size-3.5" aria-hidden /></button>}
            {tier !== undefined && <span className={`tier-badge ${tier ? '' : 'is-none'}`}>{tier ?? '未入阶'}</span>}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-1 text-xs text-[var(--gold-200)]">
            {playerId && <span className="shrink-0 font-mono text-[var(--gold-100)]" data-no-i18n>UID {uidOf(playerId)}</span>}{playerId && <span aria-hidden className="opacity-50">·</span>}<span className="whitespace-nowrap font-mono" title={playerId ?? undefined}>{playerId ? shortAddress(playerId) : '读取中'}</span>
            <button type="button" onClick={copyUid} disabled={!playerId} aria-label="复制完整钱包地址" className={settingsHref ? 'shrink-0 px-1 text-xs text-[var(--gold-300)] underline underline-offset-4 disabled:opacity-40' : 'flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-amber-300 disabled:opacity-40'}>{settingsHref ? '复制' : <Copy className="size-3.5" />}</button>
          </div>
        </div>
        {settingsHref ? <Link href={settingsHref} className="btn-ghost-gold ornate-short btn-compact shrink-0" aria-label="设置">设置</Link> : <button type="button" onClick={() => setSettingsOpen(!settingsOpen)} aria-label="设置" aria-expanded={settingsOpen} aria-controls={settingsOpen ? 'player-settings' : undefined} className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[rgba(212,148,26,0.3)] text-[var(--gold-200)] hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-amber-300"><Settings2 className="size-5" /></button>}
      </header>
      <p role="status" className={copyStatus ? 'mt-1 text-xs text-[var(--gold-200)]' : 'sr-only'}>{copyStatus}</p>
      {settingsOpen && (
        <section id="player-settings" className="panel gold-hairline mt-3 rounded-xl p-4 text-xs leading-relaxed text-[var(--gold-200)]">
          <h3 className="mb-2 font-display text-sm font-bold">匿名存档设置</h3>
          <p>当前使用匿名身份，不需要登录。清除 Cookie 或更换设备后无法自动恢复原存档。</p>
          <p className="mt-2 select-text break-all">钱包地址：{playerId}</p>
          
          <button type="button" onClick={() => setSettingsOpen(false)} className="btn-ghost-gold mt-3 rounded-md px-4 py-2">收起设置</button>
        </section>
      )}
    </div>
  )
}
