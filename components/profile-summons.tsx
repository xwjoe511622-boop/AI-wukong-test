'use client'

import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { dateTime } from '@/lib/cultivation-preview'
import { RESULT_LABEL, summonRecords } from '@/lib/summon-records'
import { PeachValue } from './peach-value'
import { useProduct } from './product-provider'
import { ProfileButtonLink, ProfileEmpty, ProfilePageHeader } from './profile-ui'

/** 召唤记录：一次召唤一行——结果、哪个仙境、时间、消耗的召唤蟠桃和它的去向（没匹配到的标「已返还」） */
export function ProfileSummons() {
  const { state, ready, now } = useProduct()
  const records = summonRecords(state, now)
  return <div className="flex flex-col gap-4">
    <ProfilePageHeader title="召唤记录" />
    {!ready ? <p role="status" className="text-sm text-[var(--profile-muted)]">正在读取…</p>
      : !records.length ? <ProfileEmpty title="还没有召唤过">参与召唤后，每一次的结果、时间和消耗都会记在这里。</ProfileEmpty>
      : <ul className="flex flex-col gap-3">{records.map(r => <li key={r.key}><Link href={r.href} className={`summon-row is-${r.result}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="summon-row-result">{RESULT_LABEL[r.result]}</p>
            <h2 className="mt-1 font-display text-base text-[var(--gold-100)]">{r.realm} · {r.name}</h2>
          </div>
          <ChevronRight className="mt-1 size-4 shrink-0 text-[var(--gold-400)]" aria-hidden />
        </div>
        <dl className="summon-row-facts">
          <div><dt>{r.timeLabel}</dt><dd className="num" data-no-i18n>{dateTime(r.time)}</dd></div>
          <div><dt>参与时间</dt><dd className="num" data-no-i18n>{dateTime(r.joinedAt)}</dd></div>
          <div><dt>消耗召唤蟠桃</dt><dd>{r.cents ? <span className="inline-flex items-center gap-1.5"><PeachValue cents={r.cents} size="sm" />{r.fate && <span className={`summon-row-fate is-${r.fate === '已返还' ? 'back' : r.fate === '未返还' ? 'lost' : 'hold'}`}>{r.fate}</span>}</span> : '本阶段不消耗'}</dd></div>
        </dl>
        <p className="mt-2 text-[12px] leading-5 text-[var(--profile-muted)]">{r.step}</p>
      </Link></li>)}</ul>}
    <ProfileButtonLink href="/world" size="large" secondary>去召唤</ProfileButtonLink>
  </div>
}
