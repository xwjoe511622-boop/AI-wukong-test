'use client'

import { useProduct } from './product-provider'
import { PeachValue } from './peach-value'
import { REWARD_CLAIM_FEE_PCT, type BuyRewardRecord } from '@/lib/product-state'
import { RewardClaimCard } from './reward-claim'
import { UserName } from './user-name'
import { uidOf } from '@/lib/wallet'
import { nameFor } from '@/lib/names'
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { beijingDate } from '@/lib/summon-preview'
import { money } from '@/lib/cultivation-preview'
import { generationName, profileTime, type AccountRecord, type RewardRecord } from '@/lib/profile-rules'
import { ProfileAmount, ProfileButtonLink, ProfileEmpty, ProfilePageHeader, ProfilePager } from './profile-ui'

/** 一个 18:00 结算日：同一天要么全部进待领取，要么全部失效 */
type DayItem = { id: string; kind: 'companion' | 'tribe' | 'buy'; amountCents: number; createdAt: string; settleAt?: string; earnedAt?: string; voided?: true; reward?: RewardRecord; buy?: BuyRewardRecord }
type RewardDay = { key: string; settleAt: number; pending: boolean; voided: boolean; items: DayItem[]; total: number; companion: number; tribe: number; buy: number }
const fromReward = (r: RewardRecord): DayItem => ({ id: r.id, kind: r.rewardType, amountCents: r.amountCents, createdAt: r.createdAt, settleAt: r.settleAt, earnedAt: r.earnedAt, voided: r.voided, reward: r })
const fromBuy = (r: BuyRewardRecord): DayItem => ({ id: r.id, kind: 'buy', amountCents: r.amountCents, createdAt: r.createdAt, settleAt: r.settleAt, earnedAt: r.earnedAt, voided: r.voided, buy: r })
const DAYS_PER_PAGE = 30
const dayLabel = (at: number) => { const d = beijingDate(at); return `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日` }
const clock = (iso: string) => new Date(Date.parse(iso) + 8 * 3_600_000).toISOString().slice(11, 16)

/** 按 18:00 结算日分组：已结算的按结算时刻，待结算的按要结算的那一刻；新的在前 */
function groupByDay(settled: DayItem[], pending: DayItem[]): RewardDay[] {
  const days = new Map<string, RewardDay>()
  const add = (r: DayItem, isPending: boolean) => {
    const at = Date.parse(isPending ? (r.settleAt ?? r.createdAt) : r.createdAt)
    const key = `${isPending ? 'p' : 's'}-${at}`
    const day = days.get(key) ?? { key, settleAt: at, pending: isPending, voided: false, items: [], total: 0, companion: 0, tribe: 0, buy: 0 }
    day.items.push(r); day.total += r.amountCents; day.voided = !isPending && !!r.voided
    day[r.kind]++
    days.set(key, day)
  }
  pending.forEach(r => add(r, true)); settled.forEach(r => add(r, false))
  for (const d of days.values()) d.items.sort((a, b) => Date.parse(b.earnedAt ?? b.createdAt) - Date.parse(a.earnedAt ?? a.createdAt))
  return [...days.values()].sort((a, b) => b.settleAt - a.settleAt || Number(b.pending) - Number(a.pending))
}

export function ProfileRewardList({ initialFilter = 'all' }: { initialFilter?: string }) {
  const [filter, setFilter] = useState(['companion','tribe','buy','claims'].includes(initialFilter) ? initialFilter : 'all')
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const { state, ready, now } = useProduct()
  const members = state?.members ?? []
  const nameBy = new Map(members.map(m => [m.uid, m.nickname]))
  // 来自谁的团队：购买人或传承人所在那条线的一代同行者（他自己就是一代同行者时为空）
  const lineBy = new Map(members.map(m => [m.uid, m.generation === 1 ? undefined : m.line]))
  const pick = (list: DayItem[]) => list.filter(r => filter === 'all' || r.kind === filter)
  const days = groupByDay(pick([...(state?.rewards ?? []).map(fromReward), ...(state?.buyRewards ?? []).map(fromBuy)]), pick([...(state?.pendingRewards ?? []).map(fromReward), ...(state?.pendingBuyRewards ?? []).filter(r => r.amountCents > 0).map(fromBuy)]))
  const shown = days.slice(page * DAYS_PER_PAGE, (page + 1) * DAYS_PER_PAGE)
  // 每天默认收起（待结算也是），点开才看当天每一笔
  const isOpen = (d: RewardDay) => open[d.key] ?? false
  return <div className="flex flex-col gap-5">
    <ProfilePageHeader title="奖励明细" />
    <RewardClaimCard />
    {/* 五个标签：用和资产明细一样的圆角小按钮，一行放得下、字不挤 */}
    <div className="ledger-filter"><div role="group" aria-label="奖励类型" className="ledger-filter-row is-five">{[['all','全部'],['companion','同行'],['tribe','部族'],['buy','购桃'],['claims','领取']].map(([id,label]) => <button type="button" key={id} aria-pressed={filter === id} onClick={() => { setFilter(id); setPage(0) }}>{label}</button>)}</div></div>
    {filter === 'claims' ? <ClaimList records={state?.records ?? []} /> : <>
    {!ready ? <p role="status" className="py-6 text-center text-sm">正在读取奖励明细…</p> : shown.length ? <ul className="flex flex-col gap-3">{shown.map(d => <RewardDayItem key={d.key} day={d} now={now} open={isOpen(d)} onToggle={() => setOpen(o => ({ ...o, [d.key]: !isOpen(d) }))} showTag={filter === 'all'} nameBy={nameBy} lineBy={lineBy} />)}</ul> : <ProfileEmpty title="尚无此类记录">每天 18:00 结算后，当天的奖励会显示在这里</ProfileEmpty>}
    <ProfilePager page={page} hasMore={days.length > (page + 1) * DAYS_PER_PAGE} onPage={setPage} />
    </>}
    <ProfileButtonLink href="/me/encyclopedia#rewards" size="large" secondary>了解奖励计算规则</ProfileButtonLink>
  </div>
}

/** 一天一行：日期、总数、状态、几笔；点开看当天每一笔 */
type Names = { nameBy: Map<string, string | undefined>; lineBy: Map<string, string | undefined> }
function RewardDayItem({ day: d, now, open, onToggle, showTag, nameBy, lineBy }: { day: RewardDay; now: number; open: boolean; onToggle: () => void; showTag: boolean } & Names) {
  const today = d.pending && beijingDate(d.settleAt) === beijingDate(now)
  const title = d.pending ? (today ? '今日待结算' : '待结算') : dayLabel(d.settleAt)
  const counts = [d.companion && `同行 ${d.companion} 笔`, d.tribe && `部族 ${d.tribe} 笔`, d.buy && `购桃 ${d.buy} 笔`].filter(Boolean) as string[]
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
    {d.pending && d.buy > 0 && <p className="mt-2 text-xs text-[var(--profile-muted)]">购桃奖励为预计金额，18:00 按当时的部族有效人数和有效用户最终计算。</p>}
    {open && <ul className="reward-day-list">{d.items.map(r => r.buy ? <BuyRow key={r.id} record={r.buy} showTag={showTag} nameBy={nameBy} lineBy={lineBy} /> : <RewardRow key={r.id} record={r.reward!} showTag={showTag} nameBy={nameBy} lineBy={lineBy} />)}</ul>}
  </li>
}

const usdt = (cents: number) => `${money(cents)} USDT`

/** 有差额的一笔：你的比例 → 团队内已奖励（减） → 你得；比例和金额都带单位，上下对得上 */
function DiffLines({ base, rate, paid, got }: { base: number; rate: number; paid: number; got: number }) {
  return <dl className="reward-diff">
    <div><dt>你的比例 {rate}%</dt><dd>{usdt(Math.round(base * rate / 100))}</dd></div>
    <div><dt>团队内已奖励 {paid}%</dt><dd>−{usdt(Math.round(base * paid / 100))}</dd></div>
    <div className="is-got"><dt>你得 {got}%</dt><dd>{usdt(Math.round(base * got / 100))}</dd></div>
  </dl>
}

const TAG = { companion: '同行', tribe: '部族', buy: '购桃' } as const

/**
 * 当天的一笔（三种奖励同一个写法）：
 * 第一行：[类型] 谁 · 做了什么　　　　+金额 USDT
 * 第二行：和你的关系（一代同行者 / 来自谁的团队）· 你得 X% · 时间
 * 中间有人已拿过的（差额）：第二行不写比例，下面三行写清楚怎么算的
 */
function DetailRow({ kind, uid, action, relation, got, diff, amount, voided, at, showTag, names }: { kind: keyof typeof TAG; uid: string; action: string; relation: string; got: number; diff?: { base: number; rate: number; paid: number }; amount: number; voided?: boolean; at: string; showTag: boolean; names: Names }) {
  return <li className={`reward-day-row${voided ? ' is-void' : ''}`}>
    <div className="flex items-start justify-between gap-2">
      <p className="min-w-0 text-[13px] leading-6 text-[var(--gold-100)]">{showTag && <span className={`reward-tag is-${kind}`}>{TAG[kind]}</span>}<UserName address={uid} nickname={names.nameBy.get(uid)} /> · {action}</p>
      <span className="shrink-0"><ProfileAmount cents={amount} signed={!voided} size="sm" currency="usdt" /></span>
    </div>
    <p className="mt-0.5 text-[12px] text-[var(--profile-muted)]">{relation}{diff ? '' : ` · 你得 ${got}%`} · {clock(at)}</p>
    {diff && <DiffLines base={diff.base} rate={diff.rate} paid={diff.paid} got={got} />}
  </li>
}

/** 和你的关系：来自哪位一代同行者的团队；他自己就是一代同行者时写代数 */
const relationOf = (uid: string, gen: number | null | undefined, names: Names) => {
  const line = names.lineBy.get(uid)
  return line ? `来自 ${nameFor(line, names.nameBy.get(line)) || `UID ${uidOf(line)}`} 的团队` : generationName(gen ?? 1)
}

function RewardRow({ record: r, showTag, ...names }: { record: RewardRecord; showTag: boolean } & Names) {
  const paid = r.rewardType === 'tribe' ? r.lineRate ?? 0 : 0
  return <DetailRow kind={r.rewardType} uid={r.sourceUserId} action={`修炼利润 ${usdt(r.sourceProfitCents)}`} relation={r.rewardType === 'companion' ? generationName(r.relationshipGeneration ?? 0) : relationOf(r.sourceUserId, r.relationshipGeneration, names)} got={r.rewardRate} diff={paid ? { base: r.sourceProfitCents, rate: r.rewardRate + paid, paid } : undefined} amount={r.amountCents} voided={r.voided} at={r.earnedAt ?? r.createdAt} showTag={showTag} names={names} />
}

function BuyRow({ record: r, showTag, ...names }: { record: BuyRewardRecord; showTag: boolean } & Names) {
  return <DetailRow kind="buy" uid={r.sourceUserId} action={`购买 ${money(r.buyCents)} 蟠桃`} relation={relationOf(r.sourceUserId, 1, names)} got={r.diffRate} diff={r.belowRate > 0 ? { base: r.buyCents, rate: r.rate, paid: r.belowRate } : undefined} amount={r.amountCents} voided={r.voided} at={r.earnedAt ?? r.createdAt} showTag={showTag} names={names} />
}

/** 领取记录：每次领取一条，领了多少 USDT、扣了多少蟠桃 Gas（领取和 Gas 是同一时刻记的两笔） */
function ClaimList({ records }: { records: AccountRecord[] }) {
  const claims = records.filter(r => r.kind === 'reward_claim' || r.kind === 'buy_reward_claim')
  if (!claims.length) return <ProfileEmpty title="还没有领取记录">领取团队奖励或部族购桃奖励后，每次领了多少都会记在这里。</ProfileEmpty>
  const fees = records.filter(r => r.kind === 'claim_fee')
  return <ul className="flex flex-col gap-3">{claims.map(c => {
    const buy = c.kind === 'buy_reward_claim'
    const fee = buy ? undefined : fees.find(f => f.createdAt === c.createdAt)
    return <li key={c.id} className="profile-surface">
      <div className="flex items-baseline justify-between gap-2"><h2 className="font-display text-base text-[var(--gold-100)]">{buy ? '领取部族购桃奖励' : '领取团队奖励'}</h2><ProfileAmount cents={c.amountCents} signed currency="usdt" /></div>
      {buy && <p className="mt-2 text-xs text-[var(--profile-muted)]">免手续费</p>}
      {c.parts && <p className="mt-2 text-xs text-[var(--profile-muted)]">同行 {money(c.parts.companion)} · 部族 {money(c.parts.tribe)} USDT</p>}
      {fee && <div className="mt-2 flex items-center justify-between text-xs text-[var(--profile-muted)]"><span>Gas {REWARD_CLAIM_FEE_PCT}%</span><PeachValue cents={Math.abs(fee.amountCents)} size="xs" muted sign="-" /></div>}
      <p className="mt-2 text-xs text-[var(--profile-muted)]">{profileTime(c.createdAt)}</p>
    </li>
  })}</ul>
}
