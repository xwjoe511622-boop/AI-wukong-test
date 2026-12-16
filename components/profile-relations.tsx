'use client'

import { UserName } from './user-name'
import { CopyIcon } from './copy-icon'
import { shortAddress, uidOf } from '@/lib/wallet'
import { useEffect, useState } from 'react'
import { ArrowUpDown, ChevronDown, ChevronLeft, ChevronRight, Flag, Search, Users, X } from 'lucide-react'
import { Avatar } from './avatar'
import { MEMBER_SORTS, useProfile, useProfileList, type MemberSort } from '@/lib/use-profile'
import { nameFor } from '@/lib/names'
import { COMPANION_DEPTH, GEN_CN, TRIBE_TIERS, generationName } from '@/lib/profile-rules'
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
  // 点进某位一代同行者看他邀请的人时，上面的统计、邀请人、切换按钮都收起来，免得重复
  const [drill, setDrill] = useState<string | null>(null)
  // 点进某人的部族记一条浏览记录：手机返回手势、左上角返回，都回到一代列表，而不是退出这一页。
  // 沿用框架原有的记录内容（只多一个字段），框架照常处理，不会刷新页面
  useEffect(() => {
    const onPop = (event: PopStateEvent) => setDrill((event.state as { wukongDrill?: string } | null)?.wukongDrill ?? null)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const openDrill = (uid: string) => { try { history.pushState({ ...(history.state ?? {}), wukongDrill: uid }, '') } catch { /* 拿不到也照样打开 */ } setDrill(uid); window.scrollTo?.({ top: 0 }) }
  const closeDrill = () => { if ((history.state as { wukongDrill?: string } | null)?.wukongDrill) history.back(); else setDrill(null); window.scrollTo?.({ top: 0 }) }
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
  const drillMember = drill ? all.find(m => m.uid === drill) : undefined
  const count = (gen: number | string) => all.filter(m => gen === 'deep' ? m.generation > COMPANION_DEPTH : m.generation === Number(gen)).length
  const validOf = (gen: number) => all.filter(m => m.generation === gen && m.valid !== false).length
  return <div className="flex flex-col gap-5">
    <ProfilePageHeader title={drillMember ? `${nameFor(drillMember.uid, drillMember.nickname) || `UID ${uidOf(drillMember.uid)}`}的部族` : '同行与部族'} {...(drill ? { backLabel: '一代同行者', onBack: closeDrill } : {})} subtitle={drill ? undefined : "你直接邀请的人（一代同行者）和他们再邀请的人（二代同行者）是同行者；连同更深的层级，合起来是你的部族。"} />
    {!drill && PREVIEW_ONLY && <section aria-label="测试入口" className="rounded-xl border border-dashed border-[#7fd4c2]/50 bg-[#0d1a18]/70 p-3" data-no-i18n>
      <p className="text-[13px] font-semibold text-[#9fe6d6]">测试入口 · 仅预览页有，线上没有</p>
      <p className="mt-1 text-[12px] leading-5 text-stone-400">载入 320 人的示例团队（一代 32、二代 88、更深层 200，达到三阶部族），再点「模拟成员传承」看奖励怎么进来。</p>
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        <button type="button" disabled={all.length > 0} onClick={() => act({ type: 'demo-network' })} className="test-btn">载入示例团队</button>
        <button type="button" disabled={!all.length} onClick={() => act({ type: 'demo-reward', generation: 0 })} className="test-btn">模拟成员传承</button>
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

      {tab === 'tribe' && <section className="profile-surface" aria-labelledby="tribe-title">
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
        <div className="mt-4 flex items-end justify-between gap-3 border-t border-[var(--profile-border)] pt-3"><div><p className="mb-1.5 text-[12px] text-[var(--profile-muted)]">累计部族奖励</p><ProfileAmount cents={data.tribeCents} currency="usdt" /></div><ProfileButtonLink href="/me/rewards?filter=tribe" size="small" secondary>部族奖励明细</ProfileButtonLink></div>
      </section>}
    </>}

    <section aria-labelledby="detail-title">
      <h2 id="detail-title" className={`profile-heading ${drill ? 'sr-only' : ''}`}>{tab === 'tribe' ? '部族成员' : '同行者'}明细</h2>
      <MemberDetail key={tab} section={tab} empty={!all.length} count={count} now={now} invalid={all.filter(m => m.valid === false && (tab === 'tribe' || m.generation <= 3)).length} valid={all.filter(m => m.valid !== false && (tab === 'tribe' || m.generation <= 3)).length} all={all} drill={drill} openDrill={openDrill} />
    </section>

    <details className="profile-surface profile-article">
      <summary className="flex cursor-pointer list-none items-center justify-between font-display text-sm text-[var(--gold-200)]">奖励规则<ChevronDown className="size-4" aria-hidden /></summary>
      <p className="mt-3">同行奖励：一代同行者完成传承，按其修炼利润的 {RATES[0]}% 发 USDT；二代同行者按 {RATES[1]}%。第三代起不产生同行奖励，但计入部族。</p>
      <p>部族奖励：有效一代同行者人数与部族有效成员人数同时达标后，奖励比例分别为 {TRIBE_TIERS.map(t => `${t.rate}%`).join('、')}，按成员修炼利润发 USDT，每天 18:00 统一结算到账。</p>
      <ol className="my-2 flex flex-col gap-2">{TRIBE_TIERS.map(t => <li key={t.level} className="flex items-center justify-between gap-2 text-[12px]"><TierMedalArt level={t.level} size={34} still flat className="-my-1" /><span className="flex-1">{t.name}{level >= t.level && <span className="ml-1.5 text-[var(--gold-200)]">已达成</span>}：有效一代同行者 ≥ {t.companions} 人且部族有效成员 ≥ {t.members} 人</span><span className="shrink-0 text-[var(--gold-200)]">{t.rate}%</span></li>)}</ol>
      <p>部族奖励怎么算：同一条线上，你和这位成员之间如果已经有人入阶，他先拿他那一阶的比例，你只拿自己比例超出的部分。例如你是三阶 {TRIBE_TIERS[2].rate}%，线上有一位二阶 {TRIBE_TIERS[1].rate}%，这一单你拿 {TRIBE_TIERS[2].rate - TRIBE_TIERS[1].rate}%。线上有人与你同阶或更高时，这一单没有部族奖励。同行奖励不受影响。</p>
      <p>{VALID_RULE_SHORT}{VALID_RULE_CYCLE}未达标的成员完成传承不产生奖励；自己未达标时不能获得奖励。同行奖励在成员付款结算后马上到账；部族奖励每天 18:00 结算。两种奖励可叠加、分别记账，计算基础为成员完成传承后实际产生的修炼利润，发 USDT。</p>
      <ProfileButtonLink href="/me/encyclopedia#rewards" size="small" secondary>查看完整规则</ProfileButtonLink>
    </details>
  </div>
}
type Member = NonNullable<ReturnType<typeof useProfileList>['data']>['members'][number]
const matches = (m: Member, keyword: string) => { const k = keyword.trim().toLowerCase(); return !k || m.uid.toLowerCase().includes(k) || uidOf(m.uid).includes(k) || nameFor(m.uid, m.nickname).toLowerCase().includes(k) }
const pct = (part: number, total: number) => total ? Math.round(part / total * 100) : 0

/**
 * 成员明细。
 * 同行者：只看两代——默认只列一代、按部族人数从多到少；点一代进去看他邀请的人（你的二代）；「二代」标签平铺所有二代并注明来自谁。不做有效筛选，用「未达标优先」排序找人。
 * 部族：「各部族分布」——每位一代同行者和他带来的所有人算一个部族，默认折叠，点开看成员；可按是否有效筛选；搜索时只留搜到人的部族并自动展开。
 */
function MemberDetail({ section, empty, count, all, drill, openDrill }: { section: Section; empty: boolean; count: (gen: number | string) => number; now: number; invalid: number; valid: number; all: Member[]; drill: string | null; openDrill: (uid: string) => void }) {
  const companions = section === 'companions'
  const [page, setPage] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [sort, setSort] = useState<MemberSort>('size')
  const [generation, setGeneration] = useState<string>('1')
  const [validity, setValidity] = useState<'all' | 'valid' | 'invalid'>('all')
  const members = useProfileList(section, drill ? '2' : generation, page, 'all', keyword, sort, drill ? { parent: drill } : {})
  const byUid = new Map(all.map(m => [m.uid, m]))
  const kids = (uid: string) => all.filter(m => m.parent === uid)
  const good = (gen: number) => all.filter(m => m.generation === gen && m.valid !== false).length
  const drillMember = drill ? byUid.get(drill) : undefined
  const search = <label className="relation-search min-w-0 flex-1"><Search className="size-4 shrink-0 text-[var(--gold-400)]" aria-hidden /><input type="search" inputMode="search" value={keyword} onChange={event => { setKeyword(event.target.value); setPage(0) }} placeholder="搜索名字、UID 或地址" aria-label={companions ? '搜索同行者' : '搜索部族成员'} />{keyword && <button type="button" onClick={() => { setKeyword(''); setPage(0) }} aria-label="清空搜索"><X className="size-4" /></button>}</label>

  if (!companions) {
    const scoped = all.filter(m => matches(m, keyword))
    const ok = scoped.filter(m => m.valid !== false).length
    return <div role="tabpanel" className="mt-3">
      <div className="flex gap-2">{search}</div>
      <div role="group" aria-label="按是否有效筛选" className="relation-filter is-validity my-3">{([['all', '全部'], ['valid', '有效'], ['invalid', '未达标']] as const).map(([key, label]) => <button type="button" key={key} aria-pressed={validity === key} onClick={() => setValidity(key)}>{label}{key !== 'all' && <small>{key === 'valid' ? ok : scoped.length - ok} 人</small>}</button>)}</div>
      {empty ? <ProfileEmpty title="同行之路，从一份邀请开始">目前还没有部族成员。<div className="mt-3"><ProfileButtonLink href="/me" size="small">邀请同行者</ProfileButtonLink></div></ProfileEmpty>
        : <TribeGroups all={all} keyword={keyword} validity={validity} />}
    </div>
  }

  return <div role="tabpanel" className="mt-3">
    {drillMember && (() => {
      const own = kids(drillMember.uid), ownValid = own.filter(m => m.valid !== false).length
      const stat = (label: string, n: number, green = false) => <div className="relation-stat"><span className="block text-[12px] text-[var(--profile-muted)]">{label}</span><strong className="mt-1 block font-latin text-[30px] leading-tight tabular-nums"><span className={green ? 'relation-valid' : 'text-gold'}>{n.toLocaleString('en-US')}</span><small className="ml-1 text-[13px] font-normal text-[var(--profile-muted)]">人</small></strong></div>
      return <div className="relation-drill">
        <p className="text-[15px] text-[var(--gold-100)]"><span className="text-[var(--profile-muted)]">名称：</span><UserName address={drillMember.uid} nickname={drillMember.nickname} /></p>
        {/* 他的整个部族 */}
        <div className="mt-3 grid grid-cols-2 gap-2">{stat('部族总人数', drillMember.tribeSize ?? 0)}{stat('有效', drillMember.validTribeSize ?? 0, true)}</div>
        {/* 他直接邀请的人：有效占比进度条 */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-baseline justify-between text-[13px]"><span>他的一代同行者</span><span><span className="num text-[var(--gold-100)]">{own.length}</span> 人 / <span className="relation-valid">有效 {ownValid} 人</span></span></div>
          <progress className="profile-progress is-valid" max={Math.max(1, own.length)} value={ownValid} aria-label={`他的一代同行者 ${own.length} 人，其中有效 ${ownValid} 人`} />
        </div>
      </div>
    })()}
    {drillMember && <h3 className="mb-2 mt-1 flex items-baseline gap-2 text-[15px] text-[var(--gold-100)]">他的一代同行者<span className="text-[12px] text-[var(--profile-muted)]"><span className="num">{kids(drillMember.uid).length}</span> 人</span></h3>}
    <div className={`flex gap-2 ${drill ? 'mb-3' : ''}`}>
      {search}
      <label className="relation-sort"><ArrowUpDown className="size-3.5 shrink-0 text-[var(--gold-400)]" aria-hidden /><select value={sort} onChange={event => { setSort(event.target.value as MemberSort); setPage(0) }} aria-label="排序方式">{MEMBER_SORTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    </div>
    {!drill && <div role="group" aria-label="按代数" className="relation-filter my-3">{GENS.map(g => <button type="button" key={g} aria-pressed={generation === String(g)} onClick={() => { setGeneration(String(g)); setPage(0) }}>{GEN_CN[g]} <span className="num">{count(g)}</span> 人<span className="relation-valid">有效 {good(g)} 人</span></button>)}</div>}
    {!members.data ? <p role="status" className="text-xs">正在读取成员…</p>
      : empty ? <ProfileEmpty title="同行之路，从一份邀请开始">目前还没有同行者。<div className="mt-3"><ProfileButtonLink href="/me" size="small">邀请同行者</ProfileButtonLink></div></ProfileEmpty>
      : !members.data.members.length ? <ProfileEmpty title={drill ? '他还没有邀请别人' : '没有符合条件的同行者'}>{keyword ? '检查一下名字、UID 或地址。' : drill ? '他邀请的人会显示在这里。' : '换一个分类看看。'}</ProfileEmpty>
      : <ul className="flex flex-col gap-2.5">{members.data.members.map(m => {
        const from = m.generation === 2 && !drill && m.parent ? byUid.get(m.parent) : undefined
        const open = !drill && m.generation === 1 ? () => { setKeyword(''); openDrill(m.uid) } : undefined
        return <MemberCard key={`${m.uid}-${m.joinedAt}`} m={m} onOpen={open}
          note={from ? <>来自：<UserName address={from.uid} nickname={from.nickname} /></> : undefined} />
      })}</ul>}
    <div className="mt-3"><ProfilePager page={page} hasMore={members.data?.hasMore ?? false} onPage={setPage} /></div>
  </div>
}

/** 一张成员卡：名字 + 状态；UID、地址；账户等级、层级、部族人数（同行者另有有效人数）。一代同行者可点开看他邀请的人 */
function MemberCard({ m, note, onOpen }: { m: Member; note?: React.ReactNode; onOpen?: () => void }) {
  const tier = TRIBE_TIERS.find(t => t.level === m.level)
  // 一代同行者：整张卡可点，右边有箭头，按下去有反馈；复制按钮自己拦住点击，不会误开
  const press = onOpen ? { role: 'button', tabIndex: 0, 'aria-label': `查看 ${nameFor(m.uid, m.nickname) || uidOf(m.uid)} 的一代同行者`, onClick: onOpen, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen() } } } : {}
  return <li className={`member-card ${m.valid === false ? 'is-bad' : ''} ${onOpen ? 'is-open' : ''}`} {...press}>
    {onOpen && <ChevronRight className="member-arrow" aria-hidden />}
    <div className="member-head">
      <span className="member-name"><UserName address={m.uid} nickname={m.nickname} /></span>
      <span className={`member-chip ${m.valid === false ? 'is-bad' : 'is-ok'}`}><span className="member-dot" aria-hidden />{m.valid === false ? '未达标' : '有效用户'}</span>
    </div>
    <p className="member-ids">
      <span className="flex items-center gap-1"><span className="font-mono text-[var(--gold-200)]" data-no-i18n>UID {uidOf(m.uid)}</span><CopyIcon value={uidOf(m.uid)} label="UID" /></span>
      <span className="flex items-center gap-1"><span className="font-mono" data-no-i18n>{shortAddress(m.uid)}</span><CopyIcon value={m.uid} label="钱包地址" /></span>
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

/** 各部族分布：每位一代同行者和他带来的所有人算一个部族；默认折叠，点开看成员。搜索时只留搜到人的部族并自动展开 */
function TribeGroups({ all, keyword, validity }: { all: Member[]; keyword: string; validity: 'all' | 'valid' | 'invalid' }) {
  const [open, setOpen] = useState<Set<string>>(new Set())
  const searching = !!keyword.trim()
  const groups = all.filter(m => m.generation === 1).map(head => {
    // 他的部族 = 他带来的所有人，不含他自己（他本人是这一行的标题）
    const team = all.filter(x => x.line === head.uid)
    const shown = team.filter(m => matches(m, keyword) && (validity === 'all' || (m.valid !== false) === (validity === 'valid')))
      .sort((a, b) => (a.generation ?? 0) - (b.generation ?? 0) || (b.tribeSize ?? 0) - (a.tribeSize ?? 0))
    return { head, size: team.length, valid: team.filter(x => x.valid !== false).length, shown }
  }).sort((a, b) => b.size - a.size).filter(g => {
    // 一代本人未达标，筛「未达标」时这一行也要出来（标题上标红），人数才对得上；搜到他本人也算
    const headHit = (validity === 'all' || (g.head.valid !== false) === (validity === 'valid')) && matches(g.head, keyword) && (searching || validity !== 'all')
    return !(searching || validity !== 'all') || g.shown.length > 0 || headHit
  })
  const toggle = (uid: string) => setOpen(prev => { const next = new Set(prev); if (next.has(uid)) next.delete(uid); else next.add(uid); return next })
  return <section aria-labelledby="groups-title">
    <h3 id="groups-title" className="text-[14px] text-[var(--gold-100)]">各部族分布</h3>
    <p className="mt-0.5 mb-2 text-[11.5px] leading-5 text-[var(--profile-muted)]">每位一代同行者和他带来的所有人，算作一个部族。点开查看成员。</p>
    {!groups.length ? <ProfileEmpty title="没有符合条件的部族成员">{searching ? '检查一下名字、UID 或地址。' : '换一个分类看看。'}</ProfileEmpty>
      : <ul className="flex flex-col gap-2">{groups.map(({ head, size, valid, shown }) => {
        const expanded = searching || open.has(head.uid)
        return <li key={head.uid} className="tribe-group">
          <button type="button" onClick={() => toggle(head.uid)} aria-expanded={expanded} className="tribe-group-head">
            <span className="min-w-0 flex-1 truncate text-left"><UserName address={head.uid} nickname={head.nickname} />的部族{head.valid === false && <span className="tribe-head-bad">未达标</span>}</span>
            <span className="shrink-0 text-[12.5px]"><span className="num">{size}</span> 人 / <span className="relation-valid">有效 {valid} 人</span></span>
            <span className="relation-line-bar" aria-hidden><i style={{ width: `${pct(valid, size)}%` }} /></span>
            <ChevronDown className={`size-4 shrink-0 text-[var(--gold-200)] transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden />
          </button>
          {expanded && <ul className="flex flex-col gap-2.5 px-2 pb-2.5">{shown.length ? shown.map(m => <MemberCard key={m.uid} m={m} note={<>属于 <UserName address={head.uid} nickname={head.nickname} /> 的部族</>} />) : <li className="py-2 text-center text-[12px] text-[var(--profile-muted)]">这个部族里没有符合条件的成员</li>}</ul>}
        </li>
      })}</ul>}
  </section>
}
function Progress({ label, value, target }: { label: string; value: number; target: number }) {
  return <div><div className="mb-1.5 flex justify-between text-xs"><span>{label}</span><span className="tabular-nums text-[var(--gold-200)]">{value} / {target}<span className="ml-2 text-[var(--profile-muted)]">{value >= target ? '已达标' : `还需 ${target - value} 人`}</span></span></div><progress className="profile-progress" max={target} value={Math.min(value, target)} aria-label={`${label} ${value} 人，目标 ${target} 人`} /></div>
}
