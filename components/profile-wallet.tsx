'use client'

import { LEDGER_LABELS, profileTime } from '@/lib/profile-rules'
import { AssetCard } from './asset-card'
import { AssetStatusChip, AssetStatusNote } from './asset-status'
import { useProduct } from './product-provider'
import { ProfileAmount, ProfileButtonLink, ProfileEmpty, ProfilePageHeader } from './profile-ui'
import { WALLET_MODES, type WalletMode } from './wallet-dialog'

/**
 * 我的资产：资产卡（上面的充值、转账、购买蟠桃点了是弹框）+ 最近记录。
 * 从别处带着 ?mode=deposit 之类的链接进来时，直接把对应的弹框打开。
 */
export function ProfileWallet({ initialMode }: { initialMode?: string }) {
  const { state } = useProduct()
  const records = (state?.records ?? []).filter(r => r.amountCents !== 0 && ['deposit', 'withdraw', 'withdraw_fee', 'usdt_transfer_fee', 'withdraw_refund', 'recharge', 'buy_pay', 'transfer_out', 'transfer_in', 'reward_transfer', 'transfer_fee', 'reward_claim', 'buy_reward_claim', 'claim_fee', 'gas'].includes(r.kind)).slice(0, 10)
  return <div className="flex flex-col gap-4">
    <ProfilePageHeader title="我的资产" />
    <AssetCard actions openMode={WALLET_MODES.some(([id]) => id === initialMode) ? initialMode as WalletMode : undefined} />

    <section aria-labelledby="asset-records"><h2 id="asset-records" className="profile-heading mb-3">最近记录</h2>
      {records.length ? <ul className="profile-list flex flex-col">{records.map(r => <li key={r.id} className="border-b border-[var(--profile-border)] py-3.5"><div className="flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-sm text-[var(--gold-100)]">{LEDGER_LABELS[r.kind] ?? '资产变动'}<AssetStatusChip record={r} /></h3><ProfileAmount cents={r.amountCents} signed={r.status !== 'confirming' && r.status !== 'rejected'} size="md" currency={r.currency} /></div><p className="mt-1 text-[12px] text-[var(--profile-muted)]">{r.kind === 'transfer_out' ? `${r.description.replace(/：.*$/, '')} · ` : ''}{profileTime(r.createdAt)}</p><AssetStatusNote record={r} /></li>)}</ul>
        : <ProfileEmpty title="尚无此类记录">已完成的记录会显示在这里</ProfileEmpty>}
    </section>
    <ProfileButtonLink href="/me/ledger" size="large" secondary>全部资产明细</ProfileButtonLink>
  </div>
}
