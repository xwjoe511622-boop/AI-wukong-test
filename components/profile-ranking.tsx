'use client'

import { UserName } from './user-name'
import Link from 'next/link'
import { ChevronRight, Crown, ScrollText } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { TRIAL_MODE } from '@/lib/game-data'
import { RANKING_SIZE, ranking, type RankingRow } from '@/lib/ranking'
import { shortAddress, uidOf } from '@/lib/wallet'
import { Avatar } from './avatar'
import { CopyIcon } from './copy-icon'
import { useProduct } from './product-provider'
import { ProfileEmpty, ProfilePageHeader } from './profile-ui'

const day = (at: number) => new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit' }).format(at)
const two = (n: number) => String(n).padStart(2, '0')
const left = (ms: number) => { const t = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(t / 86400); return `${d ? `${d} 天 ` : ''}${two(Math.floor(t / 3600) % 24)}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}` }
const PLACE = { 1: '冠军', 2: '亚军', 3: '季军' } as const

/** UID 和地址各带一个复制图标 */
function Who({ uid, address, nickname, center = false }: { uid: string; address: string; nickname?: string; center?: boolean }) {
  return <span className={`rank-who ${center ? 'items-center' : ''}`}>
    {nickname !== undefined && <span className="rank-name"><UserName address={address} nickname={nickname} /></span>}
    <span className="rank-uid"><span data-no-i18n>UID {uid}</span><CopyIcon value={uid} label="UID" /></span>
    <span className="rank-addr"><span data-no-i18n>{shortAddress(address)}</span><CopyIcon value={address} label="钱包地址" /></span>
  </span>
}
/** 盈利金额：页面顶部已经标明比的是体验资产，每行不再重复「体验」标签 */
function Profit({ cents, big = false }: { cents: number; big?: boolean }) {
  return <span className={`rank-profit ${big ? 'is-big' : ''}`} data-no-i18n>+{(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}<small>USDT</small></span>
}

/** 前三名：中间冠军最高，左亚军、右季军；头像外圈金、银、铜，冠军戴冠 */
function Podium({ rows }: { rows: RankingRow[] }) {
  const order = [rows[1], rows[0], rows[2]].filter(Boolean)
  return <div className="rank-podium">{order.map(r => <div key={r.rank} className={`rank-stand is-${r.rank}`}>
    <div className="rank-face">
      {r.rank === 1 && <Crown className="rank-crown" aria-hidden />}
      <span className="rank-ring"><Avatar src={r.avatar} size={r.rank === 1 ? 76 : 60} className="!rounded-full !border-0" /></span>
      <span className="rank-medal num" data-no-i18n>{r.rank}</span>
    </div>
    <p className="rank-place">{PLACE[r.rank as 1 | 2 | 3]}</p>
    <Who uid={r.uid} address={r.address} nickname={r.nickname ?? ''} center />
    <p className="mt-1.5"><Profit cents={r.profitCents} big={r.rank === 1} /></p>
    <div className="rank-block" aria-hidden><span className="num">{r.rank}</span></div>
  </div>)}</div>
}

/** 活动规则：排名怎么算、统计什么、什么时候结算、奖励。日榜奖励还没定，先写「待公布」 */
function RulesDialog({ weekly, onClose }: { weekly: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  return <dialog ref={ref} aria-labelledby="rank-rules-title" onCancel={onClose} className="cultivation-dialog">
    <h2 id="rank-rules-title" className="font-display text-xl text-gold">{weekly ? '周榜活动规则' : '日榜活动规则'}</h2>
    <div className="rank-rules">
      <section><h3>排名方式</h3><p>{weekly ? '按本周完成传承获得的修炼盈利，从高到低排名，展示前 100 名。' : '按今日完成传承获得的修炼盈利，从高到低排名，展示前 100 名。'}盈利相同时，先达到的排在前面。</p></section>
      <section><h3>统计范围</h3><p>{weekly ? '只统计本周内完成传承的悟空；修炼值本身不计入盈利。' : '只统计今日内完成传承的悟空，统计的是体验资产产生的修炼盈利；修炼值本身不计入盈利。'}</p></section>
      <section><h3>统计时间</h3><p>{weekly ? '每周一 00:00 至周日 24:00（北京时间），每周结算一次。' : '每日 00:00 至 24:00（北京时间），次日 00:00 起重新统计。'}</p></section>
      <section><h3>{weekly ? '周榜奖励' : '日榜奖励'}</h3><p className="rank-rules-tbd">{weekly ? '前 100 名发放蟠桃奖励，具体奖励待公布。' : '奖励规则待公布，敬请期待。'}</p></section>
      <section><h3>其他说明</h3><p>如发现刷榜、作弊等异常行为，平台有权取消排名及奖励资格。本活动最终解释权归平台所有。</p></section>
    </div>
    <button autoFocus type="button" className="btn-gold mt-5 w-full text-sm" onClick={onClose}>知道了</button>
  </dialog>
}

/**
 * 盈利排行榜：最上面切「日榜 / 周榜」。现阶段开的是日榜（按体验资产的修炼盈利排名）；周榜是正式开放后的每周比赛，
 * 还没开时显示「暂未开启该活动」。上面是本期信息和我的名次，接着前三名领奖台，下面第 4–100 名。每人有头像，UID 和地址都能复制
 */
export function ProfileRanking() {
  const { state, ready, now } = useProduct()
  // 现阶段开日榜；正式开放后开周榜
  const open: 'daily' | 'weekly' = TRIAL_MODE ? 'daily' : 'weekly'
  const [tab, setTab] = useState<'daily' | 'weekly'>(open)
  const [rules, setRules] = useState(false)
  const weekly = tab === 'weekly'
  const board = ranking(state, now, weekly)
  const period = weekly ? `${day(board.from)} – ${day(board.to - 1)}` : day(board.from)
  const rest = board.rows.slice(3)
  return <div className="flex flex-col gap-4">
    <ProfilePageHeader title="排行榜" />
    {rules && <RulesDialog weekly={weekly} onClose={() => setRules(false)} />}
    <div role="tablist" aria-label="榜单" className="relation-tabs">{([['daily', '日榜'], ['weekly', '周榜']] as const).map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>

    {tab !== open ? <ProfileEmpty title="暂未开启该活动">{weekly ? '每周盈利排名赛开启后，会在这里公布' : '日榜开启后，会在这里公布'}</ProfileEmpty> : <>
    <section className="rank-hero">
      <div className="flex items-center justify-between gap-2">
        <span className="rank-chip">{board.trial ? '按体验资产盈利计算' : '每周盈利排名赛'}</span>
        <span className="text-[12px] text-[var(--gold-200)]">{weekly ? '本周' : '今日'} <span className="num" data-no-i18n>{period}</span></span>
      </div>
      <h2 className="mt-3 font-display text-[22px] leading-tight text-gold">{weekly ? '本周盈利排行' : '今日盈利排行'}</h2>
      <p className="mt-1 text-[12px] leading-5 text-[var(--gold-200)]/85">{weekly ? `按本周完成传承获得的修炼盈利排名，每周结算一次，前 ${RANKING_SIZE} 名发放蟠桃奖励。` : `按今日完成传承获得的修炼盈利排名，展示前 ${RANKING_SIZE} 名。`}</p>
      {board.trial && <p className="mt-1 text-[12px] leading-5 text-[#9fdcd3]">本榜统计的是体验资产产生的修炼盈利。</p>}
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-[12px] text-[var(--profile-muted)]">距本期结束 <span className="num text-[var(--gold-100)]" data-no-i18n>{left(board.to - now)}</span></p>
        <button type="button" onClick={() => setRules(true)} className="rank-rules-btn"><ScrollText className="size-3.5" aria-hidden />活动规则</button>
      </div>
    </section>
    {state && <section className="rank-mine">
      <span className="rank-ring is-me"><Avatar src={state.avatar} size={48} className="!rounded-full !border-0" /></span>
      <div className="min-w-0 flex-1"><p className="truncate font-display text-sm"><UserName address="" nickname={state.nickname} /></p><Who uid={uidOf(state.playerId)} address={state.playerId} /></div>
      <div className="shrink-0 text-right"><p className="font-display text-lg text-gold">{board.mine.rank ? <span className="num" data-no-i18n>第 {board.mine.rank} 名</span> : '未上榜'}</p><Link href="/house/history" className="mt-0.5 inline-flex items-center gap-0.5" aria-label="我的盈利明细，在传承历史查看"><Profit cents={board.mine.profitCents} /><ChevronRight className="size-3.5 text-[var(--gold-300)]" aria-hidden /></Link></div>
    </section>}

    {!ready ? <p role="status" className="text-sm text-[var(--profile-muted)]">正在读取…</p>
      : !board.rows.length ? <ProfileEmpty title="榜单生成中">{weekly ? '本周' : '今日'}榜单出来后会显示在这里</ProfileEmpty>
      : <>
        <Podium rows={board.rows.slice(0, 3)} />
        {rest.length > 0 && <ol className="rank-list" start={4}>{rest.map(r => <li key={r.rank} className="rank-row">
          <span className="rank-no num" data-no-i18n>{r.rank}</span>
          <span className="rank-ring is-small"><Avatar src={r.avatar} size={36} className="!rounded-full !border-0" /></span>
          <span className="min-w-0 flex-1"><Who uid={r.uid} address={r.address} nickname={r.nickname ?? ''} /></span>
          <Profit cents={r.profitCents} />
        </li>)}</ol>}
      </>}
    </>}
  </div>
}
