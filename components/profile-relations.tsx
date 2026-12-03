'use client'

import { UserName } from './user-name'
import { CopyIcon } from './copy-icon'
import { shortAddress, uidOf } from '@/lib/wallet'
import { useState } from 'react'
import { ArrowUpDown, ChevronDown, Flag, Search, Users, X } from 'lucide-react'
import { Avatar } from './avatar'
import { MEMBER_SORTS, useProfile, useProfileList, type MemberSort } from '@/lib/use-profile'
import { TRIBE_TIERS, generationName } from '@/lib/profile-rules'
import { TierMedalArt } from './tier-medal'
import { COMPANION_REWARD, PREVIEW_ONLY } from '@/lib/game-data'
import { VALID_RULE_CYCLE, VALID_RULE_SHORT } from '@/lib/valid-user'
import { useProduct } from './product-provider'
import { InviterRow } from './inviter-row'
import { ProfileAmount, ProfileButton, ProfileButtonLink, ProfileEmpty, ProfilePageHeader, ProfilePager } from './profile-ui'

const GENERATIONS = [['all', '全部'], ['1', '一代'], ['2', '二代'], ['3', '三代'], ['4', '更深层']] as const
const COMPANION_GENERATIONS = [['all', '全部'], ['1', '一代'], ['2', '二代'], ['3', '三代']] as const
type Section = 'companions' | 'tribe'
const DAY = 86_400_000

/** 同行与部族在同一页：顶部切换「我的同行者 / 我的部族」，每个板块里是自己的数据和自己的成员明细（可搜索、排序、筛选） */
export function ProfileRelations({ initial = 'companions' }: { initial?: Section }) {
  const { data, error, mutate } = useProfile()
  const { state, now, act } = useProduct()
  const [tab, setTab] = useState<Section>(initial)
  const level = data?.level ?? 0
  const next = TRIBE_TIERS.find(t => t.level > level)
  const all = state?.members ?? []
  const count = (gen: number) => all.filter(m => gen === 4 ? m.generation >= 4 : m.generation === gen).length
  const validOf = (gen: number) => all.filter(m => m.generation === gen && m.valid !== false).length
  return <div className="flex flex-col gap-5">
    <ProfilePageHeader title="同行与部族" subtitle={"你直接邀请的人（一代同行者）、他们再邀请的人（二代同行者）、再往下一代（三代同行者）是同行者；连同更深的层级，合起来是你的部族。"} />
    {PREVIEW_ONLY && <section aria-label="测试入口" className="rounded-xl border border-dashed border-[#7fd4c2]/50 bg-[#0d1a18]/70 p-3" data-no-i18n>
      <p className="text-[13px] font-semibold text-[#9fe6d6]">测试入口 · 仅预览页有，线上没有</p>
      <p className="mt-1 text-[12px] leading-5 text-stone-400">载入 320 人的示例团队（一代 32、二代 88、三代 100、更深层 100，达到三阶部族），再点「模拟成员传承」看奖励怎么进来。</p>
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        <button type="button" disabled={all.length > 0} onClick={() => act({ type: 'demo-network' })} className="test-btn">载入示例团队</button>
        <button type="button" disabled={!all.length} onClick={() => act({ type: 'demo-reward', generation: 0 })} className="test-btn">模拟成员传承</button>
        <button type="button" disabled={!all.length} onClick={() => act({ type: 'demo-clear-network' })} className="test-btn">清空示例团队</button>
      </div>
    </section>}
    <InviterRow />
    {/* 整页只有一个切换：同行者 / 部族。每个板块里是自己的数据和自己的明细，不用跳来跳去 */}
    <div role="tablist" aria-label="同行者或部族" className="relation-tabs">
      <button type="button" role="tab" aria-selected={tab === 'companions'} onClick={() => setTab('companions')}>我的同行者<strong className="num">{count(1) + count(2) + count(3)}</strong><em>人</em></button>
      <button type="button" role="tab" aria-selected={tab === 'tribe'} onClick={() => setTab('tribe')}>我的部族<strong className="num">{all.length}</strong><em>人</em></button>
    </div>
    {error ? <div role="alert" className="profile-surface"><p className="text-sm">{error.message}</p><ProfileButton onClick={() => mutate()}>重试</ProfileButton></div> : !data ? <p role="status" className="text-sm">正在读取同行关系…</p> : <>
      {tab === 'companions' && <section className="profile-surface" aria-labelledby="companions-title">
        <div className="flex items-center justify-between"><h2 id="companions-title" className="profile-heading">我的同行者</h2><Users className="size-5 text-[var(--gold-400)]" /></div>
        <div className="mt-3 grid grid-cols-3 gap-2 companion-gens">
          <div className="relation-stat"><span className="block text-[12px] text-[var(--profile-muted)]">一代同行者</span><strong className="my-1 block font-latin text-[30px] leading-tight tabular-nums"><span className="text-gold">{count(1)}</span><small className="ml-1 text-[13px] font-normal text-[var(--profile-muted)]">人</small></strong><span className="block text-[12px] leading-5 text-[var(--profile-muted)]">有效 {validOf(1)}<br />未达标 {count(1) - validOf(1)}</span><span className="mt-1 block text-[12px] text-[var(--gold-200)]">奖励比例 {COMPANION_REWARD.generation1}%</span></div>
          <div className="relation-stat"><span className="block text-[12px] text-[var(--profile-muted)]">二代同行者</span><strong className="my-1 block font-latin text-[30px] leading-tight tabular-nums"><span className="text-gold">{count(2)}</span><small className="ml-1 text-[13px] font-normal text-[var(--profile-muted)]">人</small></strong><span className="block text-[12px] leading-5 text-[var(--profile-muted)]">有效 {validOf(2)}<br />未达标 {count(2) - validOf(2)}</span><span className="mt-1 block text-[12px] text-[var(--gold-200)]">奖励比例 {COMPANION_REWARD.generation2}%</span></div>
          <div className="relation-stat"><span className="block text-[12px] text-[var(--profile-muted)]">三代同行者</span><strong className="my-1 block font-latin text-[30px] leading-tight tabular-nums"><span className="text-gold">{count(3)}</span><small className="ml-1 text-[13px] font-normal text-[var(--profile-muted)]">人</small></strong><span className="block text-[12px] leading-5 text-[var(--profile-muted)]">有效 {validOf(3)}<br />未达标 {count(3) - validOf(3)}</span><span className="mt-1 block text-[12px] text-[var(--gold-200)]">奖励比例 {COMPANION_REWARD.generation3}%</span></div>
        </div>
        <div className="mt-3 flex items-end justify-between gap-3 border-t border-[var(--profile-border)] pt-3"><div><p className="mb-1.5 text-[12px] text-[var(--profile-muted)]">累计同行奖励</p><ProfileAmount cents={data.companionCents} /></div><ProfileButtonLink href="/me/rewards?filter=companion" size="small" secondary>同行奖励明细</ProfileButtonLink></div>
      </section>}

      {tab === 'tribe' && <section className="profile-surface" aria-labelledby="tribe-title">
        <div className="flex items-center justify-between"><h2 id="tribe-title" className="profile-heading">我的部族</h2><Flag className="size-5 text-[var(--gold-400)]" /></div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="relation-stat"><span className="block text-[12px] text-[var(--profile-muted)]">部族总人数</span><strong className="my-1 block font-latin text-[30px] leading-tight tabular-nums"><span className="text-gold">{all.length}</span><small className="ml-1 text-[13px] font-normal text-[var(--profile-muted)]">人</small></strong><span className="text-[12px] text-[var(--profile-muted)]">有效 {data.members} · 未达标 {all.length - data.members}</span></div>
          <div className="relation-stat"><span className="block text-[12px] text-[var(--profile-muted)]">当前部族等级</span><div className="flex items-center justify-between gap-1"><strong className="shrink-0 whitespace-nowrap font-display text-[28px] font-bold leading-[44px] text-gold">{level ? `${TRIBE_TIERS[level - 1].short}阶` : '未入阶'}</strong><TierMedalArt level={level} size={62} still flat className="-my-3 mr-2" /></div><span className="text-[12px] text-[var(--gold-200)]">奖励比例 {TRIBE_TIERS.find(t => t.level === level)?.rate ?? 0}%</span></div>
        </div>
        {next ? <div className="mt-4 flex flex-col gap-3 border-t border-[var(--profile-border)] pt-3">
          <p className="flex justify-between text-xs text-[var(--gold-200)]"><span>下一阶 · {next.name}</span><span>奖励比例 {next.rate}%</span></p>
          <Progress label="有效一代同行者" value={data.direct} target={next.companions} />
          <Progress label="部族有效成员" value={data.members} target={next.members} />
          <p className="text-[12px] text-[var(--profile-muted)]">两个条件同时满足后自动晋升。</p>
        </div> : <p className="mt-4 border-t border-[var(--profile-border)] pt-3 text-xs leading-6 text-[var(--gold-200)]">已达最高阶。部族奖励比例 {TRIBE_TIERS[2].rate}%，每天 18:00 结算。</p>}
        <div className="mt-4 flex items-end justify-between gap-3 border-t border-[var(--profile-border)] pt-3"><div><p className="mb-1.5 text-[12px] text-[var(--profile-muted)]">累计部族奖励</p><ProfileAmount cents={data.tribeCents} /></div><ProfileButtonLink href="/me/rewards?filter=tribe" size="small" secondary>部族奖励明细</ProfileButtonLink></div>
      </section>}
    </>}

    <section aria-labelledby="detail-title">
      <h2 id="detail-title" className="profile-heading">{tab === 'tribe' ? '部族成员' : '同行者'}明细</h2>
      <MemberDetail key={tab} section={tab} empty={!all.length} count={count} now={now} invalid={all.filter(m => m.valid === false && (tab === 'tribe' || m.generation <= 3)).length} valid={all.filter(m => m.valid !== false && (tab === 'tribe' || m.generation <= 3)).length} />
    </section>

    <details className="profile-surface profile-article">
      <summary className="flex cursor-pointer list-none items-center justify-between font-display text-sm text-[var(--gold-200)]">奖励规则<ChevronDown className="size-4" aria-hidden /></summary>
      <p className="mt-3">同行奖励：一代同行者完成传承，按其修炼增长的 {COMPANION_REWARD.generation1}% 发蟠桃；二代同行者按 {COMPANION_REWARD.generation2}%，三代同行者按 {COMPANION_REWARD.generation3}%。第四代起不产生同行奖励，但计入部族。</p>
      <p>部族奖励：有效一代同行者人数与部族有效成员人数同时达标后，奖励比例分别为 {TRIBE_TIERS.map(t => `${t.rate}%`).join('、')}，发蟠桃，每天 18:00 统一结算到账。</p>
      <ol className="my-2 flex flex-col gap-2">{TRIBE_TIERS.map(t => <li key={t.level} className="flex items-center justify-between gap-2 text-[12px]"><TierMedalArt level={t.level} size={34} still flat className="-my-1" /><span className="flex-1">{t.name}{level >= t.level && <span className="ml-1.5 text-[var(--gold-200)]">已达成</span>}：有效一代同行者 ≥ {t.companions} 人且部族有效成员 ≥ {t.members} 人</span><span className="shrink-0 text-[var(--gold-200)]">{t.rate}%</span></li>)}</ol>
      <p>部族奖励按级差计算：同一条线上，你和这位成员之间如果已经有人入阶，他先拿他那一阶的比例，你只拿自己比例超出的部分。例如你是三阶 {TRIBE_TIERS[2].rate}%，线上有一位二阶 {TRIBE_TIERS[1].rate}%，这一单你拿 {TRIBE_TIERS[2].rate - TRIBE_TIERS[1].rate}%。线上有人与你同阶或更高时，这一单没有部族奖励。同行奖励不参与级差。</p>
      <p>{VALID_RULE_SHORT}{VALID_RULE_CYCLE}未达标的成员完成传承不产生奖励；自己未达标时不能获得奖励。同行奖励在成员付款结算后马上到账；部族奖励每天 18:00 结算。两种奖励可叠加、分别记账，计算基础为成员完成传承后实际产生的修炼增长，按 1 蟠桃 = 1 USDT 折算。</p>
      <ProfileButtonLink href="/me/encyclopedia#rewards" size="small" secondary>查看完整规则</ProfileButtonLink>
    </details>
  </div>
}
const joinedDate = (joinedAt: string) => new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(Date.parse(joinedAt))
/** 一份明细：每人一张卡（UID、地址缩写、账户状态、层级、级别、创建日期）；搜索 UID 或钱包地址、排序、按代数筛选、只看未达标 */
function MemberDetail({ section, empty, count, now, invalid, valid }: { section: Section; empty: boolean; count: (gen: number) => number; now: number; invalid: number; valid: number }) {
  const [page, setPage] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [sort, setSort] = useState<MemberSort>('newest')
  const [generation, setGeneration] = useState<(typeof GENERATIONS)[number][0]>('all')
  const [validity, setValidity] = useState<'all' | 'valid' | 'invalid'>('all')
  const members = useProfileList(section, generation, page, validity, keyword, sort)
  const generations = section === 'tribe' ? GENERATIONS : COMPANION_GENERATIONS
  const name = section === 'tribe' ? '部族成员' : '同行者'
  return <div role="tabpanel" className="mt-3">
    <div className="flex gap-2">
      <label className="relation-search min-w-0 flex-1"><Search className="size-4 shrink-0 text-[var(--gold-400)]" aria-hidden /><input type="search" inputMode="search" value={keyword} onChange={event => { setKeyword(event.target.value); setPage(0) }} placeholder={`搜索${name}名字、UID 或地址`} aria-label={`搜索${name}钱包地址`} />{keyword && <button type="button" onClick={() => { setKeyword(''); setPage(0) }} aria-label="清空搜索"><X className="size-4" /></button>}</label>
      <label className="relation-sort"><ArrowUpDown className="size-3.5 shrink-0 text-[var(--gold-400)]" aria-hidden /><select value={sort} onChange={event => { setSort(event.target.value as MemberSort); setPage(0) }} aria-label="排序方式">{MEMBER_SORTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    </div>
    {<div className="my-3 flex items-center gap-2">
      <div role="group" aria-label="按代数筛选" className="relation-filter min-w-0 flex-1">{generations.map(([key, label]) => <button type="button" key={key} aria-pressed={generation === key} onClick={() => { setGeneration(key); setPage(0) }}>{label}{key !== 'all' && <small>{count(Number(key))}</small>}</button>)}</div>
    </div>}
    <div className="mb-2 flex items-center justify-between gap-3">
      <div role="group" aria-label="按是否有效筛选" className="relation-filter is-validity min-w-0">{([['all', '全部'], ['valid', '有效'], ['invalid', '未达标']] as const).map(([key, label]) => <button type="button" key={key} aria-pressed={validity === key} onClick={() => { setValidity(key); setPage(0) }}>{label}{key !== 'all' && <small>{key === 'valid' ? valid : invalid}</small>}</button>)}</div>
      <p className="text-[12px] text-[var(--profile-muted)]">符合条件 {members.data?.total ?? 0} 人</p>
    </div>
    {!members.data ? <p role="status" className="text-xs">正在读取成员…</p>
      : empty ? <ProfileEmpty title="同行之路，从一份邀请开始">目前还没有{name}。<div className="mt-3"><ProfileButtonLink href="/me" size="small">邀请同行者</ProfileButtonLink></div></ProfileEmpty>
      : !members.data.members.length ? <ProfileEmpty title={`没有符合条件的${name}`}>{keyword ? '检查一下名字、UID 或地址，或换一个分类。' : '换一个分类看看。'}</ProfileEmpty>
      : <ul className="flex flex-col gap-2.5">{members.data.members.map(m => <li key={`${m.uid}-${m.joinedAt}`} className="member-card">
        <div className="flex items-center gap-3">
          <span className="avatar-ring"><Avatar src={m.avatar} size={40} /></span>
          <div className="min-w-0 flex-1"><p className="flex min-w-0 items-center gap-1.5"><span className="truncate font-display text-[15px]"><UserName address={m.uid} nickname={m.nickname} /></span><span className={`member-chip ${m.valid === false ? 'is-bad' : 'is-ok'}`}>{m.valid === false ? '未达标' : '有效'}</span></p><p className="mt-0.5 flex items-center gap-1.5"><span className="font-mono text-[13px] text-[var(--gold-100)]" data-no-i18n>UID {uidOf(m.uid)}</span><CopyIcon value={uidOf(m.uid)} label="UID" /></p><p className="mt-0.5 flex items-center gap-1.5"><span className="truncate font-mono text-[12px] text-[var(--profile-muted)]" title={m.uid} data-no-i18n>{shortAddress(m.uid)}</span><CopyIcon value={m.uid} label="钱包地址" /></p></div>
          {!!m.rewardCents && <ProfileAmount cents={m.rewardCents} size="sm" signed />}
        </div>
        <dl className="member-facts">
          <div><dt>账户状态</dt><dd className={m.valid === false ? 'is-bad' : 'is-ok'}>{m.valid === false ? '未达标' : '有效用户'}</dd></div>
          <div><dt>账户层级</dt><dd>{generationName(m.generation ?? 0)}</dd></div>
          <div><dt>账户级别</dt><dd className="flex items-center gap-1"><TierMedalArt level={m.level ?? 0} size={26} still flat className="-my-1" />{TRIBE_TIERS.find(t => t.level === m.level)?.name ?? '未入阶'}</dd></div>
          <div><dt>加入时间</dt><dd className="num" data-no-i18n>{joinedDate(m.joinedAt)}</dd></div>
        </dl>
      </li>)}</ul>}
    <div className="mt-3"><ProfilePager page={page} hasMore={members.data?.hasMore ?? false} onPage={setPage} /></div>
  </div>
}
function Progress({ label, value, target }: { label: string; value: number; target: number }) {
  return <div><div className="mb-1.5 flex justify-between text-xs"><span>{label}</span><span className="tabular-nums text-[var(--gold-200)]">{value} / {target}<span className="ml-2 text-[var(--profile-muted)]">{value >= target ? '已达标' : `还需 ${target - value} 人`}</span></span></div><progress className="profile-progress" max={target} value={Math.min(value, target)} aria-label={`${label} ${value} 人，目标 ${target} 人`} /></div>
}
