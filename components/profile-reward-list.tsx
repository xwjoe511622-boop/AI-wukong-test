'use client'

import { useProduct } from './product-provider'
import { PeachValue } from './peach-value'
import { REWARD_CLAIM_FEE_PCT } from '@/lib/product-state'
import { RewardClaimCard } from './reward-claim'
import { UserName } from './user-name'
import { CopyIcon } from './copy-icon'
import { shortAddress, uidOf } from '@/lib/wallet'
import { useState } from 'react'
import { useProfileList } from '@/lib/use-profile'
import { generationName, profileTime, type AccountRecord, type RewardRecord } from '@/lib/profile-rules'
import { ProfileAmount, ProfileButton, ProfileButtonLink, ProfileEmpty, ProfilePageHeader, ProfilePager } from './profile-ui'

export function ProfileRewardList({ initialFilter = 'all' }: { initialFilter?: string }) {
  const [filter, setFilter] = useState(['companion','tribe','claims'].includes(initialFilter) ? initialFilter : 'all')
  const [page, setPage] = useState(0)
  const { data, error, isLoading, mutate: retry } = useProfileList('rewards', filter === 'claims' ? 'all' : filter, page)
  const { state } = useProduct()
  const members = state?.members ?? []
  const nameBy = new Map(members.map(m => [m.uid, m.nickname]))
  return <div className="flex flex-col gap-5">
    <ProfilePageHeader title="奖励明细" />
    <RewardClaimCard />
    {/* 四个标签：用和资产明细一样的圆角小按钮，一行放得下、字不挤 */}
    <div className="ledger-filter"><div role="group" aria-label="奖励类型" className="ledger-filter-row is-four">{[['all','全部'],['companion','同行奖励'],['tribe','部族奖励'],['claims','领取记录']].map(([id,label]) => <button type="button" key={id} aria-pressed={filter === id} onClick={() => { setFilter(id); setPage(0) }}>{label}</button>)}</div></div>
    {filter === 'claims' ? <ClaimList records={state?.records ?? []} /> : <>
    {error ? <div role="alert" className="profile-surface"><p className="text-sm">{error.message}</p><ProfileButton onClick={() => retry()}>重试读取</ProfileButton></div> : isLoading || !data ? <p role="status" className="py-6 text-center text-sm">正在读取奖励明细…</p> : data.rewards.length ? <ul className="flex flex-col gap-4">{data.rewards.map(r => <RewardItem key={r.id} record={r} nameBy={nameBy} />)}</ul> : <ProfileEmpty title="尚无此类记录">已完成的记录会显示在这里</ProfileEmpty>}
    <ProfilePager page={page} hasMore={data?.hasMore ?? false} onPage={setPage} />
    </>}
    <ProfileButtonLink href="/me/encyclopedia#rewards" size="large" secondary>了解奖励计算规则</ProfileButtonLink>
  </div>
}
function RewardItem({ record: r, nameBy }: { record: RewardRecord; nameBy: Map<string, string | undefined> }) {
  const companion = r.rewardType === 'companion'
  return <li className="profile-surface"><div className="flex items-start justify-between gap-2"><div><h2 className="font-display text-base text-[var(--gold-100)]">{companion ? '同行奖励' : '部族奖励'}</h2><p className="mt-1 text-xs text-[var(--profile-muted)]">{companion ? generationName(r.relationshipGeneration ?? 0) : (['', '一阶部族', '二阶部族', '三阶部族'][r.tribeLevel ?? 0])}</p></div>{r.voided ? <span className="reward-void"><span className="reward-void-amount"><ProfileAmount cents={r.amountCents} currency="usdt" /></span><small>已失效</small></span> : <ProfileAmount cents={r.amountCents} signed currency="usdt" />}</div>{r.voided && <p className="mt-2 text-xs text-[var(--profile-muted)]">18:00 结算时你不是有效用户，本笔奖励已按规则失效。</p>}<dl className="mt-4 flex flex-col gap-3 border-t border-[var(--profile-border)] pt-4 text-xs"><div className="flex justify-between gap-2"><dt className="text-[var(--profile-muted)]">{companion ? '来自' : '来源成员'}</dt><dd className="flex flex-col items-end gap-1 font-mono"><span className="font-display text-[13px]"><UserName address={r.sourceUserId} nickname={nameBy.get(r.sourceUserId)} /></span><span className="inline-flex items-center gap-1" data-no-i18n>UID {uidOf(r.sourceUserId)}<CopyIcon value={uidOf(r.sourceUserId)} label="UID" /></span><span className="inline-flex items-center gap-1 text-[var(--profile-muted)]" title={r.sourceUserId} data-no-i18n>{shortAddress(r.sourceUserId)}<CopyIcon value={r.sourceUserId} label="钱包地址" /></span></dd></div><div className="flex justify-between gap-2"><dt className="text-[var(--profile-muted)]">{companion ? '奖励比例' : '部族奖励比例'}</dt><dd>{r.rewardRate}%{!companion && !!r.lineRate && <span className="ml-1 text-[var(--profile-muted)]">（本阶 {r.rewardRate + r.lineRate}% − 线上已发 {r.lineRate}%）</span>}</dd></div><div className="flex items-center justify-between gap-2"><dt className="text-[var(--profile-muted)]">对应本次修炼利润</dt><dd><ProfileAmount cents={r.sourceProfitCents} size="sm" currency="usdt" /></dd></div></dl><time dateTime={r.createdAt} className="mt-4 block text-[12px] text-[var(--profile-muted)]">{profileTime(r.createdAt)}</time></li>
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
