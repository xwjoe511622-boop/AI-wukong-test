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
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <div className="flex min-w-0 max-w-full items-center gap-1.5">
            <h2 className="min-w-0 truncate font-display text-lg font-bold tracking-wide text-gold" {...(name ? { 'data-no-i18n': true } : {})}>{name || '悟空召唤者'}</h2>
            {onRename && <button type="button" onClick={onRename} aria-label="修改用户名" title="修改用户名" className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[var(--profile-border)] text-[var(--gold-300)]"><PencilLine className="size-3.5" aria-hidden /></button>}
            {tier !== undefined && <TierMedal tier={tier} />}
            </div>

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

/** 部族徽章：用画面里同款的宝石框（金边、顶上菱尖、底下祥云），圆环正中写 0 / I / II / III。
 *  等级越高越炫：未入阶灰色不发光；一阶绿光；二阶蓝光呼吸；三阶红金大光晕 + 旋转光芒 + 扫光。点了去部族页 */
const ROMAN = ['0', 'I', 'II', 'III']
function TierMedal({ tier }: { tier: { level: number; name: string } | null }) {
  const level = Math.min(3, tier?.level ?? 0)
  return <Link href="/me/tribe" aria-label={tier ? `部族等级：${tier.name}` : '部族等级：未入阶，去看升阶条件'} title={tier ? tier.name : '未入阶'} className={`tier-medal is-l${level}`}>
    <svg viewBox="0 0 132 138" aria-hidden>
      <image href={`/assets/tier/medal-${level}.png`} width="132" height="138" />
      {/* 圆环中心在 (66, 65)；大写字母和数字高约 0.68 倍字号，基线下移半个字高就正好居中 */}
      <text x="66" y={65 + (level === 3 ? 40 : 46) * 0.34} textAnchor="middle" fontSize={level === 3 ? 40 : 46} className="tier-medal-num" data-no-i18n>{ROMAN[level]}</text>
    </svg>
  </Link>
}
