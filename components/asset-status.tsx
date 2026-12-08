'use client'

import { ExternalLink } from 'lucide-react'
import { DEPOSIT_CHAIN, DEPOSIT_CONFIRMATIONS } from '@/lib/deposit'
import { ASSET_STATUS, type AccountRecord } from '@/lib/profile-rules'

/** 充值/提现记录的状态小标签：确认中 8/15、已到账、处理中、已转出、未入账、失败 · 已退回 */
export function AssetStatusChip({ record }: { record: AccountRecord }) {
  if (!record.status) return null
  const s = ASSET_STATUS[record.status]
  return <span className={`asset-status is-${s.tone}`}>{s.label}{record.status === 'confirming' && <span className="num" data-no-i18n> {record.confirmations ?? 0}/{DEPOSIT_CONFIRMATIONS}</span>}</span>
}

/** 链上交易哈希：点开去 BscScan 查看 */
export function TxLink({ hash }: { hash?: string }) {
  if (!hash || !/^0x[0-9a-fA-F]{64}$/.test(hash)) return null
  return <a href={`${DEPOSIT_CHAIN.explorer}/tx/${hash}`} target="_blank" rel="noopener noreferrer" className="asset-tx">
    <span className="num" data-no-i18n>{hash.slice(0, 8)}…{hash.slice(-6)}</span><ExternalLink className="size-3" aria-hidden /><span className="sr-only">在 BscScan 查看</span>
  </a>
}

/** 记录下面的补充说明：未入账/失败的原因 + 交易哈希 */
export function AssetStatusNote({ record }: { record: AccountRecord }) {
  if (!record.status) return null
  const reason = (record.status === 'rejected' || record.status === 'failed') && record.reason
  if (!reason && !record.txHash) return null
  return <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px] text-[var(--profile-muted)]">
    {reason && <span className="text-[#f0a07a]">{reason}</span>}
    <TxLink hash={record.txHash} />
  </p>
}
