'use client'

import Link from 'next/link'
import { UserName } from './user-name'
import { CopyIcon } from './copy-icon'
import { shortAddress, uidOf } from '@/lib/wallet'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpDown, ChevronDown, ChevronRight, Flag, Search, Users, X, Info } from 'lucide-react'
import { Avatar } from './avatar'
import { MEMBER_SORTS, useProfile, useProfileList, type MemberSort } from '@/lib/use-profile'
import { nameFor } from '@/lib/names'
import { COMPANION_DEPTH, GEN_CN, TRIBE_TIERS, generationName } from '@/lib/profile-rules'
import { buyRewardRate } from '@/lib/buy-reward'
import { TierMedalArt } from './tier-medal'
import { COMPANION_REWARD, PREVIEW_ONLY } from '@/lib/game-data'
import { VALID_RULE_CYCLE, VALID_RULE_SHORT } from '@/lib/valid-user'
import { useProduct } from './product-provider'
import { InviterRow } from './inviter-row'
import { ProfileAmount, ProfileButton, ProfileButtonLink, ProfileEmpty, ProfilePageHeader, ProfilePager } from './profile-ui'

/** 同行者有几代跟着同行奖励表走；部族多一个「更深层」 */
const GENS = Array.from({ length: COMPANION_DEPTH }, (_, i) => i + 1)
const RATES: number[] = Object.values(COMPANION_REWARD)
const GENERATIONS: [string, string][] = [['all', '全部'], ...GENS.map(g => [String(g), GEN_CN[g]] as [string, string]), ['deep', '更深层']]
type Section = 'companions' | 'tribe'
const DAY = 86_400_000

/** 同行与部族在同一页：顶部切换「我的同行者 / 我的部族」，每个板块里是自己的数据和自己的成员明细（可搜索、排序、筛选） */
export function ProfileRelations({ initial = 'companions' }: { initial?: Section }) {
  const { data, error, mutate } = useProfile()
  const { state, now, act } = useProduct()
  const [tab, setTab] = useState<Section>(initial)
  // 点进某位一代同行者的部族页时，上面的统计、邀请人、切换按钮都收起来，免得重复
  const [drill, setDrillState] = useState<Drill | null>(null)
  const scrollBack = useRef(0)
  // 点进部族页记一条浏览记录：手机返回手势、左上角返回，都回到列表原来的位置，而不是退出这一页。
  // 沿用框架原有的记录内容（只多一个字段），框架照常处理，不会刷新页面
  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const next = (event.state as { wukongDrill?: Drill } | null)?.wukongDrill ?? null
      setDrillState(next)
      if (!next) requestAnimationFrame(() => window.scrollTo?.({ top: scrollBack.current }))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const openDrill = (next: Drill) => {
    scrollBack.current = window.scrollY
    try { history.pushState({ ...(history.state ?? {}), wukongDrill: next }, '') } catch { /* 拿不到也照样打开 */ }
    setDrillState(next); window.scrollTo?.({ top: 0 })
  }
  const closeDrill = () => {
    if ((history.state as { wukongDrill?: Drill } | null)?.wukongDrill) history.back()
    else { setDrillState(null); requestAnimationFrame(() => window.scrollTo?.({ top: scrollBack.current })) }
  }
  // 预览：第一次进来自动载入示例团队；旧版示例数据（没有邀请关系，点不开二代）自动换成新的
  useEffect(() => {
    if (!PREVIEW_ONLY || !state) return
    const old = state.members.length > 0 && !state.members.some(m => m.parent)
    let first = false
    try { first = !state.members.length && !sessionStorage.getItem('wukong-demo-team'); sessionStorage.setItem('wukong-demo-team', '1') } catch { /* 无痕模式拿不到也没关系 */ }
    if (old || first) act({ type: 'demo-network' })
  }, [state, act])
  const level = data?.level ?? 0
  const next = TRIBE_TIERS.find(t => t.level > level)
  const all = state?.members ?? []
  const drillMember = drill ? all.find(m => m.uid === drill.uid) : undefined
  const count = (gen: number | string) => all.filter(m => gen === 'deep' ? m.generation > COMPANION_DEPTH : m.generation === Number(gen)).length
  const validOf = (gen: number) => all.filter(m => m.generation === gen && m.valid !== false).length
  return <div className="flex flex-col gap-5">
    <ProfilePageHeader title={drillMember ? `${nameFor(drillMember.uid, drillMember.nickname) || `UID ${uidOf(drillMember.uid)}`}的部族` : '同行与部族'} {...(drill ? { backLabel: drill.from === 'tribe' ? '部族' : '一代同行者', onBack: closeDrill } : {})} subtitle={drill ? undefined : "你直接邀请的人（一代同行者）和他们再邀请的人（二代同行者）是同行者；连同更深的层级，合起来是你的部族。"} />
    {!drill && PREVIEW_ONLY && <section aria-label="测试入口" className="rounded-xl border border-dashed border-[#7fd4c2]/50 bg-[#0d1a18]/70 p-3" data-no-i18n>
      <p className="text-[13px] font-semibold text-[#9fe6d6]">测试入口 · 仅预览页有，线上没有</p>
      <p className="mt-1 text-[12px] leading-5 text-stone-400">载入 320 人的示例团队（一代 32、二代 88、更深层 200，达到三阶部族），再点「模拟成员传承」「模拟成员购桃」看奖励怎么进来。</p>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button type="button" disabled={all.length > 0} onClick={() => act({ type: 'demo-network' })} className="test-btn">载入示例团队</button>
        <button type="button" disabled={!all.length} onClick={() => act({ type: 'demo-reward', generation: 0 })} className="test-btn">模拟成员传承</button>
        <button type="button" disabled={!all.length} onClick={() => act({ type: 'demo-buy-reward' })} className="test-btn">模拟成员购桃</button>
        <button type="button" disabled={!all.length} onClick={() => act({ type: 'demo-clear-network' })} className="test-btn">清空示例团队</button>
      </div>
    </section>}
    {!drill && <InviterRow />}
    {/* 整页只有一个切换：同行者 / 部族。每个板块里是自己的数据和自己的明细，不用跳来跳去 */}
    {!drill && <div role="tablist" aria-label="同行者或部族" className="relation-tabs">
      <button type="button" role="tab" aria-selected={tab === 'companions'} onClick={() => setTab('companions')}>我的同行者<strong className="num">{GENS.reduce((n, g) => n + count(g), 0)}</strong><em>人</em></button>
      <button type="button" role="tab" aria-selected={tab === 'tribe'} onClick={() => setTab('tribe')}>我的部族<strong className="num">{all.length}</strong><em>人</em></button>
    </div>}
    {error ? <div role="alert" className="profile-surface"><p className="text-sm">{error.message}</p><ProfileButton onClick={() => mutate()}>重试</ProfileButton></div> : !data ? <p role="status" className="text-sm">正在读取同行关系…</p> : <>
      {tab === 'companions' && !drill && <section className="profile-surface" aria-labelledby="companions-title">
        <div className="flex items-center justify-between"><h2 id="companions-title" className="profile-heading">我的同行者</h2><Users className="size-5 text-[var(--gold-400)]" /></div>
        <div className={`mt-3 grid gap-2 companion-gens ${GENS.length > 2 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {GENS.map(g => <div key={g} className="relation-stat"><span className="block text-[12px] text-[var(--profile-muted)]">{GEN_CN[g]}同行者</span><strong className="my-1 block font-latin text-[30px] leading-tight tabular-nums"><span className="text-gold">{count(g)}</span><small className="ml-1 text-[13px] font-normal text-[var(--profile-muted)]">人</small></strong><span className="block text-[12px] leading-5 text-[var(--profile-muted)]"><span className="relation-valid">有效 {validOf(g)} 人</span></span><span className="mt-1 block text-[12px] text-[var(--gold-200)]">奖励比例 {RATES[g - 1]}%</span></div>)}
        </div>
        <div className="mt-3 flex items-end justify-between gap-3 border-t border-[var(--profile-border)] pt-3"><div><p className="mb-1.5 text-[12px] text-[var(--profile-muted)]">累计同行奖励</p><ProfileAmount cents={data.companionCents} currency="usdt" /></div><ProfileButtonLink href="/me/rewards?filter=companion" size="small" secondary>同行奖励明细</ProfileButtonLink></div>
      </section>}

      {tab === 'tribe' && !drill && <section className="profile-surface" aria-labelledby="tribe-title">
        <div className="flex items-center justify-between"><h2 id="tribe-title" className="profile-heading">我的部族</h2><Flag className="size-5 text-[var(--gold-400)]" /></div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="relation-stat"><span className="block text-[12px] text-[var(--profile-muted)]">部族总人数</span><strong className="my-1 block font-latin text-[30px] leading-tight tabular-nums"><span className="text-gold">{all.length}</span><small className="ml-1 text-[13px] font-normal text-[var(--profile-muted)]">人</small></strong><span className="text-[12px]"><span className="relation-valid">有效 {data.members} 人</span></span></div>
          <div className="relation-stat"><span className="block text-[12px] text-[var(--profile-muted)]">当前部族等级</span><div className="flex items-center justify-between gap-1"><strong className="shrink-0 whitespace-nowrap font-display text-[28px] font-bold leading-[44px] text-gold">{level ? `${TRIBE_TIERS[level - 1].short}阶` : '未入阶'}</strong><TierMedalArt level={level} size={62} still flat className="-my-3 mr-2" /></div><span className="text-[12px] text-[var(--gold-200)]">奖励比例 {TRIBE_TIERS.find(t => t.level === level)?.rate ?? 0}%</span></div>
        </div>
        {next ? <div className="mt-4 flex flex-col gap-3 border-t border-[var(--profile-border)] pt-3">
          <p className="flex justify-between text-xs text-[var(--gold-200)]"><span>下一阶 · {next.name}</span><span>奖励比例 {next.rate}%</span></p>
          <Progress label="有效一代同行者" value={data.direct} target={next.companions} />
          <Progress label="部族有效成员" value={data.members} target={next.members} />
          <p className="text-[12px] text-[var(--profile-muted)]">两个条件同时满足后自动晋升。</p>
        </div> : <p className="mt-4 border-t border-[var(--profile-border)] pt-3 text-xs leading-6 text-[var(--gold-200)]">已达最高阶。部族奖励比例 {TRIBE_TIERS[2].rate}%，每天 18:00 结算。</p>}
        {/* 部族购桃奖励比例：按整个部族有效人数实时变化；每笔实际所得按差额，以奖励明细为准 */}
        <details className="buy-rate mt-4 border-t border-[var(--profile-border)] pt-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[12px] text-[var(--profile-muted)]">部族购桃奖励比例<Info className="size-3.5" aria-label="说明" /></span>
            <strong className="font-display text-lg text-[var(--gold-100)]">{buyRewardRate(data.members) ? `${buyRewardRate(data.members)}%` : '未达 10 人'}</strong>
          </summary>
          <p className="mt-2 text-[12px] leading-5 text-[var(--profile-muted)]">按部族有效人数（{data.members} 人）实时计算。每笔按购买时的比例、以差额发放，实际所得以奖励明细为准。<Link href="/me/encyclopedia#buy-rewards" className="ml-1 text-[var(--gold-200)] underline underline-offset-2">查看规则</Link></p>
        </details>
        <div className="mt-4 flex items-end justify-between gap-3 border-t border-[var(--profile-border)] pt-3"><div><p className="mb-1.5 text-[12px] text-[var(--profile-muted)]">累计部族奖励</p><ProfileAmount cents={data.tribeCents} currency="usdt" /></div><ProfileButtonLink href="/me/rewards?filter=tribe" size="small" secondary>部族奖励明细</ProfileButtonLink></div>
      </section>}
    </>}

    <section aria-labelledby="detail-title">
      <h2 id="detail-title" className={`profile-heading ${drill ? 'sr-only' : ''}`}>{tab === 'tribe' ? '部族成员' : '同行者'}明细</h2>
      {/* 列表一直保留（只是藏起来），返回时筛选、搜索、位置都还在 */}
      {drill && drillMember && <TribePage key={`${drill.uid}-${drill.view}-${drill.validity}`} head={drillMember} all={all} initial={drill} onOpen={openDrill} />}
      <div hidden={!!drill}><MemberDetail key={tab} section={tab} empty={!all.length} count={count} now={now} invalid={all.filter(m => m.valid === false && (tab === 'tribe' || m.generation <= 3)).length} valid={all.filter(m => m.valid !== false && (tab === 'tribe' || m.generation <= 3)).length} all={all} openDrill={openDrill} /></div>
    </section>

    <details className="profile-surface profile-article">
      <summary className="flex cursor-pointer list-none items-center justify-between font-display text-sm text-[var(--gold-200)]">奖励规则<ChevronDown className="size-4" aria-hidden /></summary>
      <p className="mt-3">同行奖励：一代同行者完成传承，按其修炼利润的 {RATES[0]}% 发 USDT；二代同行者按 {RATES[1]}%。第三代起不产生同行奖励，但计入部族。</p>
      <p>部族奖励：有效一代同行者人数与部族有效成员人数同时达标后，奖励比例分别为 {TRIBE_TIERS.map(t => `${t.rate}%`).join('、')}，按成员修炼利润发 USDT，每天 18:00 统一结算，那一刻是有效用户才发放。</p>
      <ol className="my-2 flex flex-col gap-2">{TRIBE_TIERS.map(t => <li key={t.level} className="flex items-center justify-between gap-2 text-[12px]"><TierMedalArt level={t.level} size={34} still flat className="-my-1" /><span className="flex-1">{t.name}{level >= t.level && <span className="ml-1.5 text-[var(--gold-200)]">已达成</span>}：有效一代同行者 ≥ {t.companions} 人且部族有效成员 ≥ {t.members} 人</span><span className="shrink-0 text-[var(--gold-200)]">{t.rate}%</span></li>)}</ol>
      <p>部族奖励怎么算：同一条线上，你和这位成员之间如果已经有人入阶，他先拿他那一阶的比例，你只拿自己比例超出的部分。例如你是三阶 {TRIBE_TIERS[2].rate}%，线上有一位二阶 {TRIBE_TIERS[1].rate}%，这一单你拿 {TRIBE_TIERS[2].rate - TRIBE_TIERS[1].rate}%。线上有人与你同阶或更高时，这一单没有部族奖励。同行奖励不受影响。</p>
      <p>{VALID_RULE_SHORT}{VALID_RULE_CYCLE}成员完成传承就会产生奖励，与成员是否有效无关；同行奖励和部族奖励都在每天 18:00 统一结算，那时你是有效用户才能领取，否则当天奖励按规则失效。两种奖励可叠加、分别记账，计算基础为成员完成传承后实际产生的修炼利润，发 USDT。</p>
      <ProfileButtonLink href="/me/encyclopedia#rewards" size="small" secondary>查看完整规则</ProfileButtonLink>
    </details>
  </div>
}
type Member = NonNullable<ReturnType<typeof useProfileList>['data']>['members'][number]
type Validity = 'all' | 'valid' | 'invalid'
/** 部族页：看谁（uid）、先看哪个标签（他的一代同行者 / 全部成员）、全部成员预先筛好的状态；from 决定左上角返回写什么 */
type Drill = { uid: string; view: 'gen1' | 'all'; validity: Validity; from: Section }
const isValid = (m: Member) => m.valid !== false
const PAGE = 20
/** 三代及更深的部族成员不显示完整 UID 和钱包地址：部族大了以后，避免名单被整理去私信诈骗 */
const isPrivate = (m: Member) => (m.generation ?? 0) > COMPANION_DEPTH
const matches = (m: Member, keyword: string) => {
  const k = keyword.trim().toLowerCase()
  if (!k) return true
  if (nameFor(m.uid, m.nickname).toLowerCase().includes(k) || uidOf(m.uid).includes(k)) return true
  return !isPrivate(m) && m.uid.toLowerCase().includes(k)
}
const byValidity = (v: Validity) => (m: Member) => v === 'all' || isValid(m) === (v === 'valid')
const ValidityTabs = ({ value, onChange, list }: { value: Validity; onChange: (v: Validity) => void; list: Member[] }) => {
  const ok = list.filter(isValid).length
  return <div role="group" aria-label="按是否有效筛选" className="relation-filter is-validity my-3">{([['all', '全部', list.length], ['valid', '有效', ok], ['invalid', '未达标', list.length - ok]] as const).map(([key, label, n]) => <button type="button" key={key} aria-pressed={value === key} onClick={() => onChange(key)}>{label}<small>{n} 人</small></button>)}</div>
}
const SearchBox = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) =>
  <label className="relation-search min-w-0 flex-1"><Search className="size-4 shrink-0 text-[var(--gold-400)]" aria-hidden /><input type="search" inputMode="search" value={value} onChange={event => onChange(event.target.value)} placeholder="搜索名字或 UID" aria-label={label} />{value && <button type="button" onClick={() => onChange('')} aria-label="清空搜索"><X className="size-4" /></button>}</label>

/** 长列表每次显示 20 人，滑到底自动再显示 20 人（正式版对应后端分页接口） */
function useMore<T>(list: T[], resetKey: string) {
  const [n, setN] = useState(PAGE)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { setN(PAGE) }, [resetKey])
  useEffect(() => {
    const node = ref.current
    if (!node || n >= list.length || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) setN(v => v + PAGE) }, { rootMargin: '300px' })
    io.observe(node); return () => io.disconnect()
  }, [n, list.length])
  const more = n < list.length ? <div ref={ref} className="py-3 text-center"><button type="button" onClick={() => setN(v => v + PAGE)} className="text-[12.5px] text-[var(--gold-200)]">再看 {Math.min(PAGE, list.length - n)} 人（共 {list.length} 人）</button></div> : null
  return { shown: list.slice(0, n), more }
}

/**
 * 成员明细。
 * 同行者：只看两代——默认只列一代、按部族人数从多到少；点一代进他的部族页；「二代」标签平铺所有二代并注明来自谁。
 * 部族：部族都是从一代延伸下去的，所以按一代看分布——全部 / 有效 / 未达标切换时，显示哪些部族、怎么排、突出哪个数都跟着变；点一行进他的部族页（预先筛好）。搜索时平铺搜到的人。
 */
function MemberDetail({ section, empty, count, all, openDrill }: { section: Section; empty: boolean; count: (gen: number | string) => number; now: number; invalid: number; valid: number; all: Member[]; openDrill: (d: Drill) => void }) {
  const companions = section === 'companions'
  const [page, setPage] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [sort, setSort] = useState<MemberSort>('size')
  const [generation, setGeneration] = useState<string>('1')
  const [tribeSort, setTribeSort] = useState<TribeSort>('size')
  const members = useProfileList(section, generation, page, 'all', keyword, sort)
  const byUid = new Map(all.map(m => [m.uid, m]))
  const good = (gen: number) => all.filter(m => m.generation === gen && isValid(m)).length

  if (!companions) return <div role="tabpanel" className="mt-3">
    <div className="flex gap-2"><SearchBox value={keyword} onChange={setKeyword} label="搜索部族成员" /></div>
    {empty ? <div className="mt-3"><ProfileEmpty title="同行之路，从一份邀请开始">目前还没有部族成员。<div className="mt-3"><ProfileButtonLink href="/me" size="small">邀请同行者</ProfileButtonLink></div></ProfileEmpty></div>
      : keyword.trim() ? <SearchResults all={all} keyword={keyword} byUid={byUid} openDrill={openDrill} />
      : <TribeDistribution all={all} sort={tribeSort} onSort={setTribeSort} openDrill={openDrill} />}
  </div>

  return <div role="tabpanel" className="mt-3">
    <div className="flex gap-2">
      <SearchBox value={keyword} onChange={v => { setKeyword(v); setPage(0) }} label="搜索同行者" />
      <label className="relation-sort"><ArrowUpDown className="size-3.5 shrink-0 text-[var(--gold-400)]" aria-hidden /><select value={sort} onChange={event => { setSort(event.target.value as MemberSort); setPage(0) }} aria-label="排序方式">{MEMBER_SORTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    </div>
    <div role="group" aria-label="按代数" className="relation-filter my-3">{GENS.map(g => <button type="button" key={g} aria-pressed={generation === String(g)} onClick={() => { setGeneration(String(g)); setPage(0) }}>{GEN_CN[g]} <span className="num">{count(g)}</span> 人<span className="relation-valid">有效 {good(g)} 人</span></button>)}</div>
    {!members.data ? <p role="status" className="text-xs">正在读取成员…</p>
      : empty ? <ProfileEmpty title="同行之路，从一份邀请开始">目前还没有同行者。<div className="mt-3"><ProfileButtonLink href="/me" size="small">邀请同行者</ProfileButtonLink></div></ProfileEmpty>
      : !members.data.members.length ? <ProfileEmpty title="没有符合条件的同行者">{keyword ? '检查一下名字或 UID。' : '换一个分类看看。'}</ProfileEmpty>
      : <ul className="flex flex-col gap-2.5">{members.data.members.map(m => {
        const from = m.generation === 2 && m.parent ? byUid.get(m.parent) : undefined
        const open = m.generation === 1 ? () => { setKeyword(''); openDrill({ uid: m.uid, view: 'gen1', validity: 'all', from: 'companions' }) } : undefined
        return <MemberCard key={`${m.uid}-${m.joinedAt}`} m={m} onOpen={open} note={from ? <>来自：<UserName address={from.uid} nickname={from.nickname} /></> : undefined} />
      })}</ul>}
    <div className="mt-3"><ProfilePager page={page} hasMore={members.data?.hasMore ?? false} onPage={setPage} /></div>
  </div>
}

type TribeSort = 'size' | 'invalid'
/** 部族分布：每位一代同行者带来的所有人算一个部族（不含他本人）。每行三个数加双色条；顶部一句总结；排序可选人数最多 / 未达标最多 */
function TribeDistribution({ all, sort, onSort, openDrill }: { all: Member[]; sort: TribeSort; onSort: (s: TribeSort) => void; openDrill: (d: Drill) => void }) {
  const rows = all.filter(m => m.generation === 1).map(head => {
    const team = all.filter(x => x.line === head.uid)
    const ok = team.filter(isValid).length
    return { head, size: team.length, ok, bad: team.length - ok }
  })
  const list = sort === 'invalid'
    ? [...rows].sort((a, b) => b.bad - a.bad || Number(isValid(a.head)) - Number(isValid(b.head)) || b.size - a.size)
    : [...rows].sort((a, b) => b.size - a.size)
  const totalBad = all.filter(m => !isValid(m)).length
  const badTribes = rows.filter(r => r.bad > 0 || !isValid(r.head)).length
  const { shown, more } = useMore(list, sort)
  return <section aria-label="部族分布" className="mt-3">
    <div className="mb-2 flex items-center justify-between gap-2">
      <p className="min-w-0 text-[12.5px] leading-5 text-[var(--profile-muted)]">{totalBad ? <>未达标 <span className="text-[#f2a08f]">{totalBad} 人</span>，分布在 <span className="text-[var(--gold-100)]">{badTribes} 个部族</span></> : <span className="relation-valid">全部成员都是有效用户</span>}</p>
      <label className="relation-sort shrink-0"><ArrowUpDown className="size-3.5 shrink-0 text-[var(--gold-400)]" aria-hidden /><select value={sort} onChange={event => onSort(event.target.value as TribeSort)} aria-label="部族排序">
        <option value="size">人数最多</option><option value="invalid">未达标最多</option>
      </select></label>
    </div>
    <ul className="flex flex-col gap-2">{shown.map(({ head, size, ok, bad }) => <li key={head.uid}>
      {/* 按「未达标最多」排时点进去，直接停在这个部族的未达标成员；按人数排时看全部 */}
      <button type="button" onClick={() => openDrill({ uid: head.uid, view: 'all', validity: sort === 'invalid' && bad > 0 ? 'invalid' : 'all', from: 'tribe' })} className="tribe-row">
        <span className="flex min-w-0 items-center justify-between gap-2">
          <span className="min-w-0 truncate text-left text-[14px] text-[var(--gold-100)]"><UserName address={head.uid} nickname={head.nickname} />的部族{!isValid(head) && <span className="tribe-head-bad">本人未达标</span>}</span>
          <span className="shrink-0 text-[13px]">共 <span className="num">{size}</span> 人</span>
        </span>
        <span className="mt-2 flex items-center gap-2">
          <span className="tribe-bar" aria-hidden><i className="is-ok" style={{ width: `${size ? ok / size * 100 : 0}%` }} /><i className="is-bad" style={{ width: `${size ? bad / size * 100 : 0}%` }} /></span>
          <span className="shrink-0 text-[11.5px]"><span className="relation-valid">有效 {ok}</span><span className="text-[var(--profile-muted)]"> · </span><span className={bad ? 'text-[#f2a08f]' : 'text-[var(--profile-muted)]'}>未达标 {bad}</span></span>
          <ChevronRight className="size-4 shrink-0 text-[var(--gold-200)]" aria-hidden />
        </span>
      </button>
    </li>)}</ul>
    {more}
  </section>
}

/** 搜索结果：平铺搜到的人，注明来自哪位一代同行者；点「看他所在的部族」进那个部族页 */
function SearchResults({ all, keyword, byUid, openDrill }: { all: Member[]; keyword: string; byUid: Map<string, Member>; openDrill: (d: Drill) => void }) {
  const list = all.filter(m => matches(m, keyword)).sort((a, b) => (a.generation ?? 0) - (b.generation ?? 0))
  const { shown, more } = useMore(list, keyword)
  return <section aria-label="搜索结果" className="mt-3">
    <p className="mb-2 text-[12px] text-[var(--profile-muted)]">搜到 <span className="num text-[var(--gold-100)]">{list.length}</span> 人</p>
    {!list.length ? <ProfileEmpty title="没有找到">检查一下名字或 UID。</ProfileEmpty>
      : <ul className="flex flex-col gap-2.5">{shown.map(m => {
        const head = m.generation === 1 ? m : m.line ? byUid.get(m.line) : undefined
        return <MemberCard key={m.uid} m={m} note={head && head !== m ? <>来自：<UserName address={head.uid} nickname={head.nickname} /></> : undefined}
          onOpen={head ? () => openDrill({ uid: head.uid, view: head === m ? 'gen1' : 'all', validity: 'all', from: 'tribe' }) : undefined} openLabel={head === m ? undefined : '所在部族'} />
      })}</ul>}
    {more}
  </section>
}

/** 某位一代同行者的部族页：顶部人数；「他的一代同行者」和「全部成员」两个标签；全部成员可筛有效 / 未达标、搜索，滑到底自动加载 */
function TribePage({ head, all, initial }: { head: Member; all: Member[]; initial: Drill; onOpen?: (d: Drill) => void }) {
  const [view, setView] = useState(initial.view)
  const [validity, setValidity] = useState<Validity>(initial.validity)
  const [keyword, setKeyword] = useState('')
  const [sort, setSort] = useState<MemberSort>(initial.validity === 'all' ? 'invalid' : 'size')
  const own = all.filter(m => m.parent === head.uid), ownValid = own.filter(isValid).length
  const team = all.filter(m => m.line === head.uid)
  const order = (a: Member, b: Member) => sort === 'invalid' ? Number(isValid(a)) - Number(isValid(b)) || (b.tribeSize ?? 0) - (a.tribeSize ?? 0)
    : sort === 'newest' ? Date.parse(b.joinedAt) - Date.parse(a.joinedAt) : sort === 'oldest' ? Date.parse(a.joinedAt) - Date.parse(b.joinedAt) : (b.tribeSize ?? 0) - (a.tribeSize ?? 0)
  const base = view === 'gen1' ? own : team
  const list = base.filter(m => matches(m, keyword)).filter(view === 'all' ? byValidity(validity) : () => true).sort(order)
  const { shown, more } = useMore(list, `${view}-${validity}-${keyword}-${sort}`)
  const stat = (label: string, n: number, green = false) => <div className="relation-stat"><span className="block text-[12px] text-[var(--profile-muted)]">{label}</span><strong className="mt-1 block font-latin text-[30px] leading-tight tabular-nums"><span className={green ? 'relation-valid' : 'text-gold'}>{n.toLocaleString('en-US')}</span><small className="ml-1 text-[13px] font-normal text-[var(--profile-muted)]">人</small></strong></div>
  return <section aria-label="部族详情" className="-mt-2">
    <div className="relation-drill">
      <p className="text-[15px] text-[var(--gold-100)]"><span className="text-[var(--profile-muted)]">名称：</span><UserName address={head.uid} nickname={head.nickname} />{!isValid(head) && <span className="tribe-head-bad">本人未达标</span>}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">{stat('部族总人数', team.length)}{stat('有效', team.filter(isValid).length, true)}</div>
      <div className="mt-4">
        <div className="mb-1.5 flex items-baseline justify-between text-[13px]"><span>他的一代同行者</span><span><span className="num text-[var(--gold-100)]">{own.length}</span> 人 / <span className="relation-valid">有效 {ownValid} 人</span></span></div>
        <progress className="profile-progress is-valid" max={Math.max(1, own.length)} value={ownValid} aria-label={`他的一代同行者 ${own.length} 人，其中有效 ${ownValid} 人`} />
      </div>
    </div>
    <div role="tablist" aria-label="看哪些人" className="relation-tabs mt-4">
      <button type="button" role="tab" aria-selected={view === 'gen1'} onClick={() => setView('gen1')}>他的一代同行者<strong className="num">{own.length}</strong><em>人</em></button>
      <button type="button" role="tab" aria-selected={view === 'all'} onClick={() => setView('all')}>全部成员<strong className="num">{team.length}</strong><em>人</em></button>
    </div>
    <div className="mt-3 flex gap-2">
      <SearchBox value={keyword} onChange={setKeyword} label={view === 'gen1' ? '搜索他的一代同行者' : '搜索他的部族成员'} />
      <label className="relation-sort"><ArrowUpDown className="size-3.5 shrink-0 text-[var(--gold-400)]" aria-hidden /><select value={sort} onChange={event => setSort(event.target.value as MemberSort)} aria-label="排序方式">{MEMBER_SORTS.filter(([k]) => k !== 'reward').map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    </div>
    {view === 'all' ? <ValidityTabs value={validity} onChange={setValidity} list={team.filter(m => matches(m, keyword))} /> : <div className="h-3" />}
    {!list.length ? <ProfileEmpty title={base.length ? '没有符合条件的成员' : view === 'gen1' ? '他还没有邀请别人' : '他的部族还没有成员'}>{keyword ? '检查一下名字或 UID。' : base.length ? '换一个分类看看。' : '他邀请的人会显示在这里。'}</ProfileEmpty>
      : <ul className="flex flex-col gap-2.5">{shown.map(m => <MemberCard key={m.uid} m={m} />)}</ul>}
    {more}
  </section>
}

/** 一张成员卡：名字 + 状态；UID、地址；账户等级、层级、部族人数（同行者另有有效人数）。三代及更深只显示 UID 后 4 位、不显示地址 */
function MemberCard({ m, note, onOpen, openLabel }: { m: Member; note?: React.ReactNode; onOpen?: () => void; openLabel?: string }) {
  const tier = TRIBE_TIERS.find(t => t.level === m.level)
  const hidden = isPrivate(m)
  // 可点的卡片：整张可点，右边有箭头，按下去有反馈；复制按钮自己拦住点击，不会误开
  const press = onOpen ? { role: 'button', tabIndex: 0, 'aria-label': `查看 ${nameFor(m.uid, m.nickname) || uidOf(m.uid)} ${openLabel ?? '的部族'}`, onClick: onOpen, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen() } } } : {}
  return <li className={`member-card ${m.valid === false ? 'is-bad' : ''} ${onOpen ? 'is-open' : ''}`} {...press}>
    {onOpen && <ChevronRight className="member-arrow" aria-hidden />}
    <div className="member-head">
      <span className="member-name"><UserName address={m.uid} nickname={m.nickname} /></span>
      <span className={`member-chip ${m.valid === false ? 'is-bad' : 'is-ok'}`}><span className="member-dot" aria-hidden />{m.valid === false ? '未达标' : '有效用户'}</span>
    </div>
    <p className="member-ids">
      {hidden ? <span className="font-mono text-[var(--gold-200)]" data-no-i18n>UID ***{uidOf(m.uid).slice(-4)}</span>
        : <><span className="flex items-center gap-1"><span className="font-mono text-[var(--gold-200)]" data-no-i18n>UID {uidOf(m.uid)}</span><CopyIcon value={uidOf(m.uid)} label="UID" /></span>
          <span className="flex items-center gap-1"><span className="font-mono" data-no-i18n>{shortAddress(m.uid)}</span><CopyIcon value={m.uid} label="钱包地址" /></span></>}
    </p>
    {note && <p className="member-from">{note}</p>}
    <dl className="member-facts">
      <div><dt>账户等级</dt><dd><span className="truncate">{tier ? `${tier.short}阶` : '未入阶'}</span></dd></div>
      <div><dt>账户层级</dt><dd><span className="truncate">{generationName(m.generation ?? 0)}</span></dd></div>
      <div><dt>部族人数</dt><dd><span data-no-i18n><span className="num">{(m.tribeSize ?? 0).toLocaleString('en-US')}</span> 人</span>
        {m.validTribeSize !== undefined && <><span className="text-[var(--profile-muted)]">/</span><span className="relation-valid" data-no-i18n>有效 <span className="num">{m.validTribeSize.toLocaleString('en-US')}</span> 人</span></>}</dd></div>
    </dl>
  </li>
}

function Progress({ label, value, target }: { label: string; value: number; target: number }) {
  return <div><div className="mb-1.5 flex justify-between text-xs"><span>{label}</span><span className="tabular-nums text-[var(--gold-200)]">{value} / {target}<span className="ml-2 text-[var(--profile-muted)]">{value >= target ? '已达标' : `还需 ${target - value} 人`}</span></span></div><progress className="profile-progress" max={target} value={Math.min(value, target)} aria-label={`${label} ${value} 人，目标 ${target} 人`} /></div>
}
