'use client'

import { CopyIcon } from './copy-icon'
import { shortAddress, uidOf } from '@/lib/wallet'
import { useState } from 'react'
import { useProfile, useProfileList } from '@/lib/use-profile'
import { generationName, profileTime, type RewardRecord } from '@/lib/profile-rules'
import { SummonProgress } from './summon-progress'
import { ProfileAmount, ProfileButton, ProfileButtonLink, ProfileEmpty, ProfilePageHeader, ProfilePager } from './profile-ui'

export function ProfileRewardList({ initialFilter = 'all' }: { initialFilter?: string }) {
  const [filter, setFilter] = useState(['companion','tribe','summon'].includes(initialFilter) ? initialFilter : 'all')
  const [page, setPage] = useState(0)
  const { data: summary, error: summaryError, mutate } = useProfile()
  const { data, error, isLoading, mutate: retry } = useProfileList('rewards', filter, page)
  return <div className="flex flex-col gap-5">
    <ProfilePageHeader title="奖励明细" />
    <section className="profile-surface"><p className="mb-3 text-xs text-[var(--profile-muted)]">累计奖励</p>{summary ? <ProfileAmount cents={summary.totalCents} size="lg" /> : <p role="status" className="text-xs">{summaryError ? '累计奖励暂不可用' : '正在读取…'}</p>}{summaryError && <ProfileButton size="small" onClick={() => mutate()}>重试</ProfileButton>}</section>
    <div role="group" aria-label="奖励类型" className="profile-tabs">{[['all','全部'],['companion','同行奖励'],['tribe','部族奖励'],['summon','召唤奖励']].map(([id,label]) => <ProfileButton key={id} size="small" aria-pressed={filter === id} onClick={() => { setFilter(id); setPage(0) }}>{label}</ProfileButton>)}</div>
    {filter === 'summon' && <SummonProgress />}
    {error ? <div role="alert" className="profile-surface"><p className="text-sm">{error.message}</p><ProfileButton onClick={() => retry()}>重试读取</ProfileButton></div> : isLoading || !data ? <p role="status" className="py-6 text-center text-sm">正在读取奖励明细…</p> : data.rewards.length ? <ul className="flex flex-col gap-4">{data.rewards.map(r => <RewardItem key={r.id} record={r} />)}</ul> : <ProfileEmpty title="尚无此类记录">已完成的记录会显示在这里</ProfileEmpty>}
    <ProfilePager page={page} hasMore={data?.hasMore ?? false} onPage={setPage} />
    <ProfileButtonLink href="/me/encyclopedia#rewards" size="large" secondary>了解奖励计算规则</ProfileButtonLink>
  </div>
}
function RewardItem({ record: r }: { record: RewardRecord }) {
  if (r.rewardType === 'summon') return <li className="profile-surface"><div className="flex items-start justify-between gap-2"><div><h2 className="font-display text-base text-[var(--gold-100)]">召唤奖励</h2><p className="mt-1 text-xs text-[var(--profile-muted)]">累计召唤奖励</p></div><ProfileAmount cents={r.amountCents} signed /></div><dl className="mt-4 flex flex-col gap-3 border-t border-[var(--profile-border)] pt-4 text-xs"><div className="flex justify-between gap-2"><dt className="text-[var(--profile-muted)]">达成条件</dt><dd>召唤到手的修炼值累计满 <span className="num" data-no-i18n>{(r.sourceProfitCents / 100).toLocaleString('en-US')}</span> USDT</dd></div><div className="flex justify-between gap-2"><dt className="text-[var(--profile-muted)]">发放时间</dt><dd className="num" data-no-i18n>{profileTime(r.createdAt)}</dd></div></dl></li>
  const companion = r.rewardType === 'companion'
  return <li className="profile-surface"><div className="flex items-start justify-between gap-2"><div><h2 className="font-display text-base text-[var(--gold-100)]">{companion ? '同行奖励' : '部族奖励'}</h2><p className="mt-1 text-xs text-[var(--profile-muted)]">{companion ? generationName(r.relationshipGeneration ?? 0) : `${['','Ⅰ','Ⅱ','Ⅲ'][r.tribeLevel ?? 0]}阶部族`}</p></div><ProfileAmount cents={r.amountCents} signed /></div><dl className="mt-4 flex flex-col gap-3 border-t border-[var(--profile-border)] pt-4 text-xs"><div className="flex justify-between gap-2"><dt className="text-[var(--profile-muted)]">{companion ? '来自' : '来源成员'}</dt><dd className="flex flex-col items-end gap-1 font-mono"><span className="inline-flex items-center gap-1" data-no-i18n>UID {uidOf(r.sourceUserId)}<CopyIcon value={uidOf(r.sourceUserId)} label="UID" /></span><span className="inline-flex items-center gap-1 text-[var(--profile-muted)]" title={r.sourceUserId} data-no-i18n>{shortAddress(r.sourceUserId)}<CopyIcon value={r.sourceUserId} label="钱包地址" /></span></dd></div><div className="flex justify-between gap-2"><dt className="text-[var(--profile-muted)]">{companion ? '奖励比例' : '部族奖励比例'}</dt><dd>{r.rewardRate}%{!companion && !!r.lineRate && <span className="ml-1 text-[var(--profile-muted)]">（级差：本阶 {r.rewardRate + r.lineRate}% − 线上已发 {r.lineRate}%）</span>}</dd></div><div className="flex items-center justify-between gap-2"><dt className="text-[var(--profile-muted)]">对应本次修炼增长</dt><dd><ProfileAmount cents={r.sourceProfitCents} size="sm" currency="usdt" /></dd></div></dl><time dateTime={r.createdAt} className="mt-4 block text-[12px] text-[var(--profile-muted)]">{profileTime(r.createdAt)}</time></li>
}
