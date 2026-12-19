'use client'

import { useProduct } from './product-provider'
import { RewardClaimButton } from './reward-claim'
import { UserName } from './user-name'
import { CopyIcon } from './copy-icon'
import { shortAddress, uidOf } from '@/lib/wallet'
import { useState } from 'react'
import { useProfile, useProfileList } from '@/lib/use-profile'
import { generationName, profileTime, type RewardRecord } from '@/lib/profile-rules'
import { ProfileAmount, ProfileButton, ProfileButtonLink, ProfileEmpty, ProfilePageHeader, ProfilePager } from './profile-ui'

export function ProfileRewardList({ initialFilter = 'all' }: { initialFilter?: string }) {
  const [filter, setFilter] = useState(['companion','tribe'].includes(initialFilter) ? initialFilter : 'all')
  const [page, setPage] = useState(0)
  const { data: summary, error: summaryError, mutate } = useProfile()
  const { data, error, isLoading, mutate: retry } = useProfileList('rewards', filter, page)
  const members = useProduct().state?.members ?? []
  const nameBy = new Map(members.map(m => [m.uid, m.nickname]))
  return <div className="flex flex-col gap-5">
    <ProfilePageHeader title="奖励明细" />
    <section className="profile-surface flex items-center justify-between gap-3"><div className="min-w-0"><p className="mb-3 text-xs text-[var(--profile-muted)]">累计总奖励</p>{summary ? <ProfileAmount cents={summary.totalCents} size="lg" currency="usdt" /> : <p role="status" className="text-xs">{summaryError ? '累计总奖励暂不可用' : '正在读取…'}</p>}{summaryError && <ProfileButton size="small" onClick={() => mutate()}>重试</ProfileButton>}</div>{/* 领取按钮：在右边、上下居中 */}<div className="shrink-0"><RewardClaimButton /></div></section>
    <div role="group" aria-label="奖励类型" className="profile-tabs">{[['all','全部'],['companion','同行奖励'],['tribe','部族奖励']].map(([id,label]) => <ProfileButton key={id} size="small" aria-pressed={filter === id} onClick={() => { setFilter(id); setPage(0) }}>{label}</ProfileButton>)}</div>
    {error ? <div role="alert" className="profile-surface"><p className="text-sm">{error.message}</p><ProfileButton onClick={() => retry()}>重试读取</ProfileButton></div> : isLoading || !data ? <p role="status" className="py-6 text-center text-sm">正在读取奖励明细…</p> : data.rewards.length ? <ul className="flex flex-col gap-4">{data.rewards.map(r => <RewardItem key={r.id} record={r} nameBy={nameBy} />)}</ul> : <ProfileEmpty title="尚无此类记录">已完成的记录会显示在这里</ProfileEmpty>}
    <ProfilePager page={page} hasMore={data?.hasMore ?? false} onPage={setPage} />
    <ProfileButtonLink href="/me/encyclopedia#rewards" size="large" secondary>了解奖励计算规则</ProfileButtonLink>
  </div>
}
function RewardItem({ record: r, nameBy }: { record: RewardRecord; nameBy: Map<string, string | undefined> }) {
  const companion = r.rewardType === 'companion'
  return <li className="profile-surface"><div className="flex items-start justify-between gap-2"><div><h2 className="font-display text-base text-[var(--gold-100)]">{companion ? '同行奖励' : '部族奖励'}</h2><p className="mt-1 text-xs text-[var(--profile-muted)]">{companion ? generationName(r.relationshipGeneration ?? 0) : (['', '一阶部族', '二阶部族', '三阶部族'][r.tribeLevel ?? 0])}</p></div><ProfileAmount cents={r.amountCents} signed currency="usdt" /></div><dl className="mt-4 flex flex-col gap-3 border-t border-[var(--profile-border)] pt-4 text-xs"><div className="flex justify-between gap-2"><dt className="text-[var(--profile-muted)]">{companion ? '来自' : '来源成员'}</dt><dd className="flex flex-col items-end gap-1 font-mono"><span className="font-display text-[13px]"><UserName address={r.sourceUserId} nickname={nameBy.get(r.sourceUserId)} /></span><span className="inline-flex items-center gap-1" data-no-i18n>UID {uidOf(r.sourceUserId)}<CopyIcon value={uidOf(r.sourceUserId)} label="UID" /></span><span className="inline-flex items-center gap-1 text-[var(--profile-muted)]" title={r.sourceUserId} data-no-i18n>{shortAddress(r.sourceUserId)}<CopyIcon value={r.sourceUserId} label="钱包地址" /></span></dd></div><div className="flex justify-between gap-2"><dt className="text-[var(--profile-muted)]">{companion ? '奖励比例' : '部族奖励比例'}</dt><dd>{r.rewardRate}%{!companion && !!r.lineRate && <span className="ml-1 text-[var(--profile-muted)]">（本阶 {r.rewardRate + r.lineRate}% − 线上已发 {r.lineRate}%）</span>}</dd></div><div className="flex items-center justify-between gap-2"><dt className="text-[var(--profile-muted)]">对应本次修炼利润</dt><dd><ProfileAmount cents={r.sourceProfitCents} size="sm" currency="usdt" /></dd></div></dl><time dateTime={r.createdAt} className="mt-4 block text-[12px] text-[var(--profile-muted)]">{profileTime(r.createdAt)}</time></li>
}
