'use client'

import { UserName } from './user-name'
import { PREVIEW_ONLY } from '@/lib/game-data'
import { demoAddress, isAddress, shortAddress, uidOf } from '@/lib/wallet'
import { CopyIcon } from './copy-icon'
import { useProduct } from './product-provider'

/**
 * 我的邀请人：显示邀请我进来的那个人的 UID 和钱包地址，各带一个复制图标。
 * 地址由后端在用户凭邀请码进来时记下（inviterAddress）；预览页没有后端，放一个示例地址看样子。
 */
export function InviterRow() {
  const { state } = useProduct()
  const saved = state?.inviterAddress
  const address = saved && isAddress(saved) ? saved : PREVIEW_ONLY ? demoAddress('inviter') : ''
  return <div className="profile-surface flex items-center justify-between gap-3 !py-3">
    <p className="shrink-0 text-[12px] text-[var(--profile-muted)]">我的邀请人</p>
    {address ? <div className="flex min-w-0 flex-col items-end gap-1 text-[13px]">
      <span className="max-w-full truncate font-display text-[14px]"><UserName address={address} nickname={state?.inviterName} /></span>
      <span className="inline-flex items-center gap-1.5"><span className="font-mono text-[var(--gold-100)]" data-no-i18n>UID {uidOf(address)}</span><CopyIcon value={uidOf(address)} label="邀请人 UID" /></span>
      <span className="inline-flex items-center gap-1.5"><span className="font-mono text-[12px] text-[var(--profile-muted)]" title={address} data-no-i18n>{shortAddress(address)}</span><CopyIcon value={address} label="邀请人钱包地址" /></span>
    </div> : <p className="text-[13px] text-[var(--profile-muted)]">暂无邀请人</p>}
  </div>
}
