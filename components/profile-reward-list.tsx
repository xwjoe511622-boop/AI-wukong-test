'use client'

import { useProduct } from './product-provider'
import { PeachValue } from './peach-value'
import { REWARD_CLAIM_FEE_PCT } from '@/lib/product-state'
import { RewardClaimCard } from './reward-claim'
import { UserName } from './user-name'
import { CopyIcon } from './copy-icon'
import { uidOf } from '@/lib/wallet'
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { beijingDate } from '@/lib/summon-preview'
import { money } from '@/lib/cultivation-preview'
import { generationName, profileTime, type AccountRecord, type RewardRecord } from '@/lib/profile-rules'
import { ProfileAmount, ProfileButtonLink, ProfileEmpty, ProfilePageHeader, ProfilePager } from './profile-ui'

/** 一个 18:00 结算日：同一天要么全部进待领取，要么全部失效 */
type RewardDay = { key: string; settleAt: number; pending: boolean; voided: boolean; items: RewardRecord[]; total: number; companion: number; tribe: number }
const DAYS_PER_PAGE = 30
const dayLabel = (at: number) => { const d = beijingDate(at); return `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日` }
const clock = (iso: string) => new Date(Date.parse(iso) + 8 * 3_600_000).toISOString().slice(11, 16)

/** 按 18:00 结算日分组：已结算的按结算时刻，待结算的按要结算的那一刻；新的在前 */
function groupByDay(settled: RewardRecord[], pending: RewardRecord[]): RewardDay[] {
  const days = new Map<string, RewardDay>()
  const add = (r: RewardRecord, isPending: boolean) => {
    const at = Date.parse(isPending ? (r.settleAt ?? r.createdAt) : r.createdAt)
    const key = `${isPending ? 'p' : 's'}-${at}`
    const day = days.get(key) ?? { key, settleAt: at, pending: isPending, voided: false, items: [], total: 0, companion: 0, tribe: 0 }
    day.items.push(r); day.total += r.amountCents; day.voided = !isPending && !!r.voided
    if (r.rewardType === 'companion') day.companion++; else day.tribe++
    days.set(key, day)
  }
  pending.forEach(r => add(r, true)); settled.forEach(r => add(r, false))
  for (const d of days.values()) d.items.sort((a, b) => Date.parse(b.earnedAt ?? b.createdAt) - Date.parse(a.earnedAt ?? a.createdAt))
  return [...days.values()].sort((a, b) => b.settleAt - a.settleAt || Number(b.pending) - Number(a.pending))
}

export function ProfileRewardList({ initialFilter = 'all' }: { initialFilter?: string }) {
  const [filter, setFilter] = useState(['companion','tribe','claims'].includes(initialFilter) ? initialFilter : 'all')
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const { state, ready, now } = useProduct()
  const members = state?.members ?? []
  const nameBy = new Map(members.map(m => [m.uid, m.nickname]))
  const pick = (list: RewardRecord[]) => list.filter(r => filter === 'all' || r.rewardType === filter)
  const days = groupByDay(pick(state?.rewards ?? []), pick(state?.pendingRewards ?? []))
  const shown = days.slice(page * DAYS_PER_PAGE, (page + 1) * DAYS_PER_PAGE)
  // 最近一天默认展开，其余收起；点过的按点过的来
  const isOpen = (d: RewardDay) => open[d.key] ?? d.key === days[0]?.key
  return <div className="flex flex-col gap-5">
    <ProfilePageHeader title="奖励明细" />
    <RewardClaimCard />
    {/* 四个标签：用和资产明细一样的圆角小按钮，一行放得下、字不挤 */}
    <div className="ledger-filter"><div role="group" aria-label="奖励类型" className="ledger-filter-row is-four">{[['all','全部'],['companion','同行奖励'],['tribe','部族奖励'],['claims','领取记录']].map(([id,label]) => <button type="button" key={id} aria-pressed={filter === id} onClick={() => { setFilter(id); setPage(0) }}>{label}</button>)}</div></div>
    {filter === 'claims' ? <ClaimList records={state?.records ?? []} /> : <>
    {!ready ? <p role="status" className="py-6 text-center text-sm">正在读取奖励明细…</p> : shown.length ? <ul className="flex flex-col gap-3">{shown.map(d => <RewardDayItem key={d.key} day={d} now={now} open={isOpen(d)} onToggle={() => setOpen(o => ({ ...o, [d.key]: !isOpen(d) }))} nameBy={nameBy} />)}</ul> : <ProfileEmpty title="尚无此类记录">每天 18:00 结算后，当天的奖励会显示在这里</ProfileEmpty>}
    <ProfilePager page={page} hasMore={days.length > (page + 1) * DAYS_PER_PAGE} onPage={setPage} />
    </>}
    <ProfileButtonLink href="/me/encyclopedia#rewards" size="large" secondary>了解奖励计算规则</ProfileButtonLink>
  </div>
}

/** 一天一行：日期、总数、状态、几笔；点开看当天每一笔 */
function RewardDayItem({ day: d, now, open, onToggle, nameBy }: { day: RewardDay; now: number; open: boolean; onToggle: () => void; nameBy: Map<string, string | undefined> }) {
  const today = d.pending && beijingDate(d.settleAt) === beijingDate(now)
  const title = d.pending ? (today ? '今日待结算' : '待结算') : dayLabel(d.settleAt)
  const counts = [d.companion && `同行 ${d.companion} 笔`, d.tribe && `部族 ${d.tribe} 笔`].filter(Boolean) as string[]
  const status = d.pending ? `${dayLabel(d.settleAt)} 18:00 结算` : d.voided ? '已失效' : '已进入待领取'
  return <li className={`profile-surface reward-day${d.voided ? ' is-void' : ''}`}>
    <button type="button" className="reward-day-head" aria-expanded={open} onClick={onToggle}>
      <span className="min-w-0 flex-1 text-left">
        <span className="block font-display text-base text-[var(--gold-100)]">{title}</span>
        <span className="mt-1 block text-xs text-[var(--profile-muted)]">{status}</span>
        <span className="mt-0.5 block whitespace-nowrap text-xs text-[var(--profile-muted)]">{counts.join(' · ')}</span>
      </span>
      <span className={d.voided ? 'reward-day-void' : ''}><ProfileAmount cents={d.total} signed={!d.voided} currency="usdt" /></span>
      <ChevronDown className={`size-4 shrink-0 text-[var(--profile-muted)] transition-transform${open ? ' rotate-180' : ''}`} aria-hidden />
    </button>
    {d.voided && <p className="mt-2 text-xs text-[var(--profile-muted)]">18:00 结算时你不是有效用户，当天奖励已按规则失效。</p>}
    {open && <ul className="reward-day-list">{d.items.map(r => <RewardRow key={r.id} record={r} nameBy={nameBy} />)}</ul>}
  </li>
}

/** 当天的一笔：哪类、来自谁、比例、利润、金额、产生时间 */
function RewardRow({ record: r, nameBy }: { record: RewardRecord; nameBy: Map<string, string | undefined> }) {
  const companion = r.rewardType === 'companion'
  const kind = companion ? `同行奖励 · ${generationName(r.relationshipGeneration ?? 0)}` : `部族奖励 · ${['', '一阶部族', '二阶部族', '三阶部族'][r.tribeLevel ?? 0]}`
  return <li className={`reward-day-row${r.voided ? ' is-void' : ''}`}>
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-[13px] text-[var(--gold-100)]">{kind}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[var(--profile-muted)]"><UserName address={r.sourceUserId} nickname={nameBy.get(r.sourceUserId)} /><span className="inline-flex items-center gap-1 font-mono" data-no-i18n>UID {uidOf(r.sourceUserId)}<CopyIcon value={uidOf(r.sourceUserId)} label="UID" /></span></p>
      </div>
      <ProfileAmount cents={r.amountCents} signed={!r.voided} size="sm" currency="usdt" />
    </div>
    <p className="mt-1 text-[12px] text-[var(--profile-muted)]">比例 {r.rewardRate}%{!companion && !!r.lineRate && `（本阶 ${r.rewardRate + r.lineRate}% − 线上已发 ${r.lineRate}%）`} · 修炼利润 {money(r.sourceProfitCents)} · {clock(r.earnedAt ?? r.createdAt)}</p>
  </li>
}

/** 领取记录：每次领取一条，领了多少 USDT、扣了多少蟠桃 Gas（领取和 Gas 是同一时刻记的两笔） */
function ClaimList({ records }: { records: AccountRecord[] }) {
  const claims = records.filter(r => r.kind === 'reward_claim')
  if (!claims.length) return <ProfileEmpty title="还没有领取记录">领取团队奖励后，每次领了多少、扣了多少蟠桃都会记在这里。</ProfileEmpty>
  const fees = records.filter(r => r.kind === 'claim_fee')
  return <ul className="flex flex-col gap-3">{claims.map(c => {
    const fee = fees.find(f => f.createdAt === c.createdAt)
    return <li key={c.id} className="profile-surface">
      <div className="flex items-baseline justify-between gap-2"><h2 className="font-display text-base text-[var(--gold-100)]">领取团队奖励</h2><ProfileAmount cents={c.amountCents} signed currency="usdt" /></div>
      {fee && <div className="mt-2 flex items-center justify-between text-xs text-[var(--profile-muted)]"><span>Gas {REWARD_CLAIM_FEE_PCT}%</span><PeachValue cents={Math.abs(fee.amountCents)} size="xs" muted sign="-" /></div>}
      <p className="mt-2 text-xs text-[var(--profile-muted)]">{profileTime(c.createdAt)}</p>
    </li>
  })}</ul>
}
