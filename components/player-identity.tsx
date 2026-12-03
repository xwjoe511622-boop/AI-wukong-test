'use client'

import { Avatar } from './avatar'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { PencilLine, Settings2 } from 'lucide-react'
import { CopyIcon } from './copy-icon'
import { shortAddress, uidOf } from '@/lib/wallet'
import { VALID_RULE_CYCLE, VALID_RULE_SHORT } from '@/lib/valid-user'

/** tier：部族等级名（如「部族 Ⅱ 阶」）；null 表示还没入阶；不传则不显示。只是标识，不能点 */
/** name：用户自己起的名字，没有就显示「悟空召唤者」；onRename：有的话名字旁边出现「修改用户名」 */
/** valid：是否有效用户；不传则不显示。点开是有效用户的说明，达标与否说明都一样 */
export function PlayerIdentity({ playerId, settingsHref, avatar, tier, name, onRename, valid }: { playerId?: string | null; settingsHref?: string; avatar?: string; tier?: { level: number; name: string } | null; name?: string; onRename?: () => void; valid?: boolean }) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [validInfo, setValidInfo] = useState(false)

  return (
    <div className="pt-[env(safe-area-inset-top)]">
      <header className="flex min-h-16 items-center gap-2.5">
        {settingsHref ? <Link href={settingsHref} aria-label="设置头像" className="shrink-0"><Avatar src={avatar} size={52} /></Link> : <Avatar src={avatar} size={60} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className="max-w-full truncate font-display text-lg font-bold tracking-wide text-gold" {...(name ? { 'data-no-i18n': true } : {})}>{name || '悟空召唤者'}</h2>
            {tier !== undefined && <TierMedal tier={tier} />}
            {onRename && <button type="button" onClick={onRename} aria-label="修改用户名" title="修改用户名" className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[var(--profile-border)] text-[var(--gold-300)]"><PencilLine className="size-3.5" aria-hidden /></button>}

            {valid !== undefined && <button type="button" onClick={() => setValidInfo(true)} aria-haspopup="dialog" className={`valid-badge ${valid ? 'is-ok' : 'is-bad'}`}>{valid ? '有效用户' : '未达标'}</button>}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--gold-200)]">
            {playerId ? <>
              <span className="inline-flex items-center gap-1"><span className="font-mono text-[var(--gold-100)]" data-no-i18n>UID {uidOf(playerId)}</span><CopyIcon value={uidOf(playerId)} label="UID" /></span>
              <span className="inline-flex items-center gap-1"><span className="whitespace-nowrap font-mono" title={playerId} data-no-i18n>{shortAddress(playerId)}</span><CopyIcon value={playerId} label="钱包地址" /></span>
            </> : <span>读取中</span>}
          </div>
        </div>
        {settingsHref ? <Link href={settingsHref} className="btn-ghost-gold ornate-short btn-compact shrink-0" aria-label="设置">设置</Link> : <button type="button" onClick={() => setSettingsOpen(!settingsOpen)} aria-label="设置" aria-expanded={settingsOpen} aria-controls={settingsOpen ? 'player-settings' : undefined} className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[rgba(212,148,26,0.3)] text-[var(--gold-200)] hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-amber-300"><Settings2 className="size-5" /></button>}
      </header>
      {validInfo && <ValidUserDialog onClose={() => setValidInfo(false)} />}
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

function ValidUserDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  return <dialog ref={ref} aria-labelledby="valid-user-title" onCancel={onClose} className="cultivation-dialog">
    <h2 id="valid-user-title" className="font-display text-xl text-gold">有效用户</h2>
    <p className="mt-3 text-sm leading-7 text-[var(--gold-200)]">{VALID_RULE_SHORT}</p>
    <p className="mt-2 text-sm leading-7 text-[var(--gold-200)]">{VALID_RULE_CYCLE}</p>
    <p className="mt-2 text-sm leading-7 text-[var(--gold-200)]">有效用户才能获得同行奖励和部族奖励；你的同行者和部族成员也要是有效用户，才会给你带来奖励。</p>
    <button autoFocus type="button" className="btn-gold mt-5 w-full text-sm" onClick={onClose}>知道了</button>
  </dialog>
}

/** 部族徽章：名字旁边一枚盾形徽章，上面只写第几阶。一阶铜、二阶银、三阶金带光，没入阶是灰的。点了去部族页 */
const MEDAL = [
  { from: '#5a5650', to: '#2a2724', rim: '#8a857c', text: '#b5afa4' },
  { from: '#e6a26a', to: '#7a3f1a', rim: '#ffd2a6', text: '#fff1e2' },
  { from: '#f4f7fb', to: '#7d8796', rim: '#ffffff', text: '#2a3038' },
  { from: '#ffe58a', to: '#b07a12', rim: '#fff6c8', text: '#4a2e00' },
]
function TierMedal({ tier }: { tier: { level: number; name: string } | null }) {
  const level = tier?.level ?? 0
  const c = MEDAL[level]
  const id = `medal-${level}`
  return <Link href="/me/tribe" aria-label={tier ? `部族等级：${tier.name}` : '部族等级：未入阶，去看升阶条件'} title={tier ? tier.name : '未入阶'} className={`tier-medal is-l${level}`}>
    <svg viewBox="0 0 40 46" width="35" height="40" aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c.from} /><stop offset="1" stopColor={c.to} /></linearGradient></defs>
      <path d="M20 2 L37 8 V22 C37 33 29 40 20 44 C11 40 3 33 3 22 V8 Z" fill={`url(#${id})`} stroke={c.rim} strokeWidth="2" />
      <path d="M20 6 L33 10.5 V22 C33 30.5 27 36 20 39.5 C13 36 7 30.5 7 22 V10.5 Z" fill="none" stroke={c.rim} strokeOpacity=".45" strokeWidth="1" />
      <text x="20" y="28.5" textAnchor="middle" fontSize={level ? 19 : 15} fontWeight="900" fill={c.text} style={{ fontFamily: 'var(--font-display), "Noto Serif CJK SC", serif' }}>{level ? ['', '一', '二', '三'][level] : '—'}</text>
    </svg>
  </Link>
}
