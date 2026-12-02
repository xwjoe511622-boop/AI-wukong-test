'use client'

import { useState } from 'react'
import { LEVEL_BY_ID } from '@/lib/game-data'
import { dateTime } from '@/lib/cultivation-preview'
import { RESULT_LABEL, summonRecords } from '@/lib/summon-records'
import { PeachValue } from './peach-value'
import { useProduct } from './product-provider'
import { ProfileEmpty, ProfilePageHeader } from './profile-ui'
import { SummonProgress } from './summon-progress'

/** 召唤记录：单纯的记录，不带跳转、不带解释。第一行左边名称、右边状态（成功绿、失败与逾期红、等待金）；下面是召唤时间、召唤消耗及去向 */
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
    <SummonProgress />
    {!ready ? <p role="status" className="text-sm text-[var(--profile-muted)]">正在读取…</p>
      : !records.length ? <ProfileEmpty title="尚无此类记录">已完成的记录会显示在这里</ProfileEmpty>
      : <ul className="flex flex-col gap-3">{records.map(r => <li key={r.key} className={`summon-row is-${r.result} ${r.pending ? 'is-pending' : ''}`}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="min-w-0 font-display text-base text-[var(--gold-100)]">{r.realm} · {r.name}</h2>
          <p className="summon-row-result shrink-0">{RESULT_LABEL[r.result]}{r.pending && <span className="summon-row-pending">待处理</span>}</p>
        </div>
        <dl className="summon-row-facts">
          <div><dt>召唤时间</dt><dd className="num" data-no-i18n>{dateTime(r.joinedAt)}</dd></div>
          <div><dt>召唤消耗</dt><dd>{r.cents ? <span className="inline-flex items-center gap-1.5"><PeachValue cents={r.cents} size="sm" />{r.fate && <span className={`summon-row-fate is-${r.fate === '已返还' ? 'back' : r.fate === '逾期扣除' ? 'lost' : r.fate === '召唤已用' ? 'used' : 'hold'}`}>{r.fate}</span>}</span> : '本阶段不消耗'}</dd></div>
        </dl>
      </li>)}</ul>}
  </div>
}
