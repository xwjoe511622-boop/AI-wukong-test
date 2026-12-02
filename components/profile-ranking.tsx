'use client'

import { CopyIcon } from './copy-icon'
import { PREVIEW_ONLY } from '@/lib/game-data'
import { RANKING_SIZE, ranking } from '@/lib/ranking'
import { shortAddress, uidOf } from '@/lib/wallet'
import { useProduct } from './product-provider'
import { UsdtValue } from './peach-value'
import { ProfileEmpty, ProfilePageHeader } from './profile-ui'

const day = (at: number) => new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit' }).format(at)

/** 盈利排行榜：体验版每日一榜，正式版每周一榜；只列前 100 名的 UID、地址缩写和盈利。自己的名次固定在最上面 */
export function ProfileRanking() {
  const { state, ready, now } = useProduct()
  const board = ranking(state, now)
  const period = board.weekly ? `${day(board.from)} – ${day(board.to - 1)}` : day(board.from)
  return <div className="flex flex-col gap-4">
    <ProfilePageHeader title={board.weekly ? '每周盈利排行榜' : '每日盈利排行榜'} />
    <section className="profile-surface">
      <div className="flex items-center justify-between gap-3 text-[12px] text-[var(--profile-muted)]"><span>{board.weekly ? '本周' : '今日'} · <span className="num" data-no-i18n>{period}</span></span><span>前 {RANKING_SIZE} 名</span></div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div><p className="text-[12px] text-[var(--profile-muted)]">我的名次</p><p className="mt-1 font-display text-2xl text-[var(--gold-100)]">{board.mine.rank ? <span className="num" data-no-i18n>第 {board.mine.rank} 名</span> : '未上榜'}</p></div>
        <div className="text-right"><p className="text-[12px] text-[var(--profile-muted)]">我的盈利</p><p className="mt-1"><UsdtValue cents={board.mine.profitCents} size="sm" /></p></div>
      </div>
      {state && <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12px] text-[var(--profile-muted)]"><span className="inline-flex items-center gap-1" data-no-i18n>UID {uidOf(state.playerId)}<CopyIcon value={uidOf(state.playerId)} label="UID" /></span><span className="inline-flex items-center gap-1" data-no-i18n>{shortAddress(state.playerId)}<CopyIcon value={state.playerId} label="钱包地址" /></span></p>}
      {board.weekly && <p className="mt-3 border-t border-[var(--profile-border)] pt-3 text-[12px] leading-5 text-[var(--gold-200)]">每周结算一次，前 {RANKING_SIZE} 名发放蟠桃奖励。</p>}
    </section>
    {board.demo && PREVIEW_ONLY && <p className="text-center text-[12px] text-[#8fd8cc]">预览页示例数据，线上以后端榜单为准</p>}
    {!ready ? <p role="status" className="text-sm text-[var(--profile-muted)]">正在读取…</p>
      : !board.rows.length ? <ProfileEmpty title="榜单生成中">{board.weekly ? '本周' : '今日'}榜单出来后会显示在这里</ProfileEmpty>
      : <ol className="rank-list">{board.rows.map(r => <li key={r.rank} className={`rank-row ${r.rank <= 3 ? `is-top is-${r.rank}` : ''}`}>
        <span className="rank-no num" data-no-i18n>{r.rank}</span>
        <span className="min-w-0 flex-1"><span className="flex items-center gap-1 font-mono text-[13px] text-[var(--gold-100)]"><span data-no-i18n>UID {r.uid}</span><CopyIcon value={r.uid} label="UID" /></span><span className="flex items-center gap-1 font-mono text-[12px] text-[var(--profile-muted)]"><span className="truncate" data-no-i18n>{shortAddress(r.address)}</span><CopyIcon value={r.address} label="钱包地址" /></span></span>
        <UsdtValue cents={r.profitCents} size="sm" sign="+" />
      </li>)}</ol>}
  </div>
}
