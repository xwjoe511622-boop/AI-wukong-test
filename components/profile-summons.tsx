'use client'

import Link from 'next/link'
import { useState } from 'react'
import { LEVEL_BY_ID } from '@/lib/game-data'
import { ChevronRight } from 'lucide-react'
import { dateTime } from '@/lib/cultivation-preview'
import { RESULT_LABEL, summonRecords } from '@/lib/summon-records'
import { PeachValue } from './peach-value'
import { useProduct } from './product-provider'
import { ProfileButtonLink, ProfileEmpty, ProfilePageHeader } from './profile-ui'

/** 召唤记录：一次召唤一行——结果、哪个仙境、时间、消耗的召唤蟠桃和它的去向（没匹配到的标「已返还」） */
/** stage：从哪个仙境点进来的。有的话默认只看这个仙境的，页面上方可以切到「全部仙境」；从「我的记录」进来没有来源，直接看全部 */
export function ProfileSummons({ stage }: { stage?: string }) {
  const { state, ready, now } = useProduct()
  const from = stage && Object.hasOwn(LEVEL_BY_ID, stage) ? LEVEL_BY_ID[stage as keyof typeof LEVEL_BY_ID] : null
  const [onlyHere, setOnlyHere] = useState(!!from)
  const all = summonRecords(state, now)
  const records = from && onlyHere ? all.filter(r => r.stage === from.id) : all
  return <div className="flex flex-col gap-4">
    <ProfilePageHeader title="召唤记录" back={from ? `/world?stage=${from.id}` : undefined} />
    {from && <div role="group" aria-label="看哪些记录" className="asset-pick">
      <button type="button" aria-pressed={onlyHere} onClick={() => setOnlyHere(true)}>{from.realm}</button>
      <button type="button" aria-pressed={!onlyHere} onClick={() => setOnlyHere(false)}>全部仙境</button>
    </div>}
    {!ready ? <p role="status" className="text-sm text-[var(--profile-muted)]">正在读取…</p>
      : !records.length ? <ProfileEmpty title={from && onlyHere && all.length ? '这个仙境还没有召唤过' : '还没有召唤过'}>参与召唤后，每一次的结果、时间和消耗都会记在这里。</ProfileEmpty>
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
    <ProfileButtonLink href={from ? `/world?stage=${from.id}` : '/world'} size="large" secondary>去召唤</ProfileButtonLink>
  </div>
}
