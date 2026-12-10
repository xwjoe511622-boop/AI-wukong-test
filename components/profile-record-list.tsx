'use client'
import { AssetStatusChip, AssetStatusNote } from './asset-status'
import { useState } from 'react'
import { ArrowLeftRight, ArrowUpRight, Award, ChevronDown, Coins, Flame, Lock, ScrollText, ShoppingBag, Sparkles, Undo2, Users, type LucideIcon } from 'lucide-react'
import { PeachText } from './peach-value'
import { useProfileList } from '@/lib/use-profile'
import { LEDGER_LABELS, profileTime } from '@/lib/profile-rules'
import { PREHEAT } from '@/lib/game-data'
import { ProfileAmount, ProfileButton, ProfileEmpty, ProfilePageHeader, ProfilePager } from './profile-ui'

const LEDGER_ICONS: Record<string, LucideIcon> = { summon: Sparkles, summon_lock: Lock, summon_return: Undo2, summon_forfeit: Lock, summon_missed: Lock, summon_pay: ArrowUpRight, cycle: Flame, inherit: ScrollText, companion: Users, tribe: Award, recharge: ShoppingBag, buy_pay: ShoppingBag, transfer_out: ArrowLeftRight, transfer_in: ArrowLeftRight }
const MAIN_FILTERS = [['all','全部'],['lock','召唤暂扣'],['inherit','传承所得']]
const MORE_FILTERS = [['return','召唤退还'],['pay','修炼值支付'],['companion','同行奖励'],['tribe','部族奖励'],['transfer','转账'],['recharge','购买蟠桃']]
export function ProfileRecordList({ title, kind }: { title: string; kind: string }) {
  const [filter, setFilter] = useState(kind)
  const [page, setPage] = useState(0)
  const [more, setMore] = useState(false)
  const picked = MORE_FILTERS.find(([id]) => id === filter)
  // 预热期：体验资产和真实蟠桃的明细分开看
  const [scope, setScope] = useState<'trial' | 'real'>('real')
  const split = PREHEAT && kind === 'all'
  const { data, error, mutate } = useProfileList('records', split && scope === 'real' ? 'real' : filter, page)
  return <div className="flex flex-col gap-5"><ProfilePageHeader title={title} />
    {split && <div role="tablist" aria-label="资产类别" className="relation-tabs">{([['real', '真实资产'], ['trial', '体验资产']] as const).map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={scope === id} onClick={() => { setScope(id); setPage(0) }}>{label}</button>)}</div>}
    {/* 类别不横向滑动：前三个常用的直接点，其余收进「更多」 */}
    {kind === 'all' && !(split && scope === 'real') && <div className="ledger-filter">
      <div role="group" aria-label="明细类型" className="ledger-filter-row">
        {MAIN_FILTERS.map(([id, label]) => <button type="button" key={id} aria-pressed={filter === id} onClick={() => { setFilter(id); setPage(0); setMore(false) }}>{label}</button>)}
        <button type="button" aria-expanded={more} aria-controls="ledger-more" aria-pressed={!!picked} onClick={() => setMore(open => !open)}>{picked ? picked[1] : '更多'}<ChevronDown className={`size-3.5 transition-transform ${more ? 'rotate-180' : ''}`} aria-hidden /></button>
      </div>
      {more && <div id="ledger-more" role="group" aria-label="更多明细类型" className="ledger-filter-more">{MORE_FILTERS.map(([id, label]) => <button type="button" key={id} aria-pressed={filter === id} onClick={() => { setFilter(id); setPage(0); setMore(false) }}>{label}</button>)}</div>}
    </div>}
    {error ? <div role="alert" className="profile-surface"><p className="text-sm">{error.message}</p><ProfileButton onClick={() => mutate()}>重试</ProfileButton></div> : !data ? <p role="status" className="text-sm">正在读取记录…</p> : !data.records.length ? <ProfileEmpty title="尚无此类记录">已完成的记录会显示在这里</ProfileEmpty> : <ul className="ornate-list">{data.records.map(r => { const Icon = LEDGER_ICONS[r.kind] ?? Coins; return <li key={r.id} className="ornate-row">
      <span className={`ornate-node ${r.amountCents > 0 ? 'is-in' : ''}`} aria-hidden><Icon className="size-4" /></span>
      <div className="min-w-0 flex-1"><div className="flex items-baseline justify-between gap-2"><h2 className="flex items-center gap-2 font-display text-sm text-[var(--gold-100)]">{LEDGER_LABELS[r.kind] ?? '资产变动'}<AssetStatusChip record={r} /></h2><ProfileAmount cents={r.amountCents} signed={r.status !== 'confirming' && r.status !== 'rejected'} size="sm" currency={r.currency} /></div><p className="mt-1.5 text-[13px] leading-5 text-[var(--profile-muted)]"><PeachText real={r.currency === 'real'}>{r.description}</PeachText></p><time dateTime={r.createdAt} className="mt-1.5 block text-[12px] text-[var(--profile-muted)]/80">{profileTime(r.createdAt)}</time><AssetStatusNote record={r} /></div>
    </li> })}</ul>}
    <ProfilePager page={page} hasMore={data?.hasMore ?? false} onPage={setPage} />
  </div>
}
