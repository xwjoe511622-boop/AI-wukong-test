'use client'

import { ChevronDown } from 'lucide-react'
import { dateTime } from '@/lib/cultivation-preview'
import { cultivationRecords } from '@/lib/cultivation-records'
import { PeachValue, UsdtValue } from './peach-value'
import { useProduct } from './product-provider'
import { ProfileEmpty, ProfilePageHeader } from './profile-ui'

const day = (time: number) => new Date(time).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit' })

/** 修炼记录：单纯的记录，不带跳转。一只悟空一张卡片，点开看每一天；漏修的那天标「未修炼」，完成就晚一天 */
export function ProfileCultivation() {
  const { state, ready, now } = useProduct()
  const records = cultivationRecords(state, now)
  return <div className="flex flex-col gap-4">
    <ProfilePageHeader title="修炼记录" />
    {!ready ? <p role="status" className="text-sm text-[var(--profile-muted)]">正在读取…</p>
      : !records.length ? <ProfileEmpty title="尚无此类记录">已完成的记录会显示在这里</ProfileEmpty>
      : <ul className="flex flex-col gap-3">{records.map(r => <li key={r.id} className={`train-card is-${r.status === '修炼中' ? 'active' : r.status === '已传承' ? 'passed' : 'passing'}`}>
        <p className="train-card-status">{r.status}{r.due && <span className="train-card-due">今日待修炼</span>}</p>
        <h2 className="mt-1 font-display text-base text-[var(--gold-100)]">{r.realm} · {r.name}</h2>
        <dl className="summon-row-facts">
          <div><dt>开始修炼</dt><dd className="num" data-no-i18n>{dateTime(r.started)}</dd></div>
          <div><dt>修炼进度</dt><dd>已修炼 {r.doneDays} / {r.totalDays} 天{r.missedDays > 0 && <span className="train-card-missed">延期 {r.missedDays} 天</span>}</dd></div>
          <div><dt>累计消耗</dt><dd>{r.free ? '本阶段不消耗' : <PeachValue cents={r.spentCents} size="sm" />}</dd></div>
          {/* 只显示一个价格：还在手里的显示当前修炼值；已经卖出（传承完成）的显示卖出价格。不显示下一轮的价格 */}
          {r.status === '已传承' ? <div><dt>卖出价格</dt><dd><UsdtValue cents={r.nowCents} size="sm" /></dd></div> : <div><dt>修炼值</dt><dd><UsdtValue cents={r.fromCents} size="sm" /></dd></div>}
        </dl>
        <details className="train-card-days">
          <summary><span>每日明细</span><ChevronDown className="size-4" aria-hidden /></summary>
          <table>
            <thead><tr><th>第几天</th><th>日期</th><th>消耗</th></tr></thead>
            <tbody>{r.days.map(d => <tr key={d.day} className={d.state === 'missed' ? 'is-missed' : d.state === 'waiting' ? 'is-waiting' : ''}>
              <td>第 {d.day} 天</td>
              <td data-no-i18n={d.state === 'trained' ? true : undefined}>{d.state === 'trained' ? day(d.date) : d.state === 'waiting' ? '等待修炼' : '未修炼'}</td>
              <td>{d.state === 'trained' ? (d.cents ? <PeachValue cents={d.cents} size="xs" /> : '不消耗') : '—'}</td>
            </tr>)}</tbody>
          </table>
          {r.missedDays > 0 && <p className="mt-2 text-[12px] leading-5 text-[var(--profile-muted)]">漏修不扣收益，只是晚一天完成；修炼完成后延期几天就缴几天的修炼蟠桃作为罚款，缴清后才进入传承。</p>}
        </details>
      </li>)}</ul>}
  </div>
}
