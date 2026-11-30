'use client'

import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { dateTime, money } from '@/lib/cultivation-preview'
import { cultivationRecords } from '@/lib/cultivation-records'
import { PeachValue, UsdtValue } from './peach-value'
import { useProduct } from './product-provider'
import { ProfileButtonLink, ProfileEmpty, ProfilePageHeader } from './profile-ui'

const day = (time: number) => new Date(time).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit' })

/** 修炼记录：一只悟空一张卡片，点开看每一天；漏修的那天标「未修炼」 */
export function ProfileCultivation() {
  const { state, ready, now } = useProduct()
  const records = cultivationRecords(state, now)
  return <div className="flex flex-col gap-4">
    <ProfilePageHeader title="修炼记录" />
    {!ready ? <p role="status" className="text-sm text-[var(--profile-muted)]">正在读取…</p>
      : !records.length ? <ProfileEmpty title="还没有修炼记录">召唤成功、悟空进猴舍之后，每一只的修炼情况都会记在这里。</ProfileEmpty>
      : <ul className="flex flex-col gap-3">{records.map(r => <li key={r.id} className={`train-card is-${r.status === '修炼中' ? 'active' : r.status === '已传承' ? 'passed' : 'passing'}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="train-card-status">{r.status}{r.due && <span className="train-card-due">今日待修炼</span>}</p>
            <h2 className="mt-1 font-display text-base text-[var(--gold-100)]">{r.realm} · {r.name}</h2>
          </div>
          <Link href={r.href} className="train-card-go">{r.status === '已传承' ? '传承历史' : '去修炼室'}</Link>
        </div>
        <dl className="summon-row-facts">
          <div><dt>开始修炼</dt><dd className="num" data-no-i18n>{dateTime(r.started)}</dd></div>
          <div><dt>修炼进度</dt><dd>已修炼 {r.doneDays} / {r.totalDays} 天{r.missedDays > 0 && <span className="train-card-missed">漏修 {r.missedDays} 天</span>}</dd></div>
          <div><dt>累计消耗</dt><dd>{r.free ? '本阶段不消耗' : <PeachValue cents={r.spentCents} size="sm" />}</dd></div>
          <div><dt>修炼值</dt><dd className="inline-flex items-center gap-1.5" data-no-i18n><span className="num text-[var(--profile-muted)]">{money(r.fromCents)}</span><span aria-hidden>→</span><UsdtValue cents={r.nowCents} size="sm" /></dd></div>
        </dl>
        <details className="train-card-days">
          <summary><span>每天的明细</span><ChevronDown className="size-4" aria-hidden /></summary>
          <table>
            <thead><tr><th>第几天</th><th>日期</th><th>消耗</th></tr></thead>
            <tbody>{r.days.map(d => <tr key={d.day} className={d.state === 'missed' ? 'is-missed' : d.state === 'waiting' ? 'is-waiting' : ''}>
              <td>第 {d.day} 天</td>
              <td data-no-i18n={d.state === 'trained' ? true : undefined}>{d.state === 'trained' ? day(d.date) : d.state === 'waiting' ? '等待修炼' : '未修炼'}</td>
              <td>{d.state === 'trained' ? (d.cents ? <PeachValue cents={d.cents} size="xs" /> : '不消耗') : '—'}</td>
            </tr>)}</tbody>
          </table>
          {r.missedDays > 0 && <p className="mt-2 text-[12px] leading-5 text-[var(--profile-muted)]">未修炼的那天没有修炼加成，也不能补。</p>}
        </details>
      </li>)}</ul>}
    <ProfileButtonLink href="/house" size="large" secondary>去猴舍</ProfileButtonLink>
  </div>
}
