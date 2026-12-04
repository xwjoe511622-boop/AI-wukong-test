'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Stage } from '@/lib/game-data'
import { ROOMS, RULES, dateTime, due, liveCents, money, phase, sortContracts, trainedNow, type Contract } from '@/lib/cultivation-preview'
import { useCultivationPreview } from './cultivation-preview-provider'
import { CultivationVideo } from './cultivation-video'
import { ContractSlip } from './contract-slip'
import { PageBar } from './profile-ui'
import { BanNotice } from './account-notices'
import { useProduct } from './product-provider'
import { liveTradeFor } from '@/lib/trade'
import { PeachValue, PeachText } from './peach-value'

export function RoomView({ stage }: { stage: Stage }) {
  const { state, now, message } = useCultivationPreview()
  const rule = RULES[stage]
  const room = ROOMS[stage]
  const contracts = sortContracts(state.contracts.filter(c => c.stage === stage), now)
  // 画面动不动，看今天修炼了没有：本室有悟空今天修炼过就循环播放，否则静止
  const training = contracts.filter(c => phase(c, now) === '修炼中')
  const active = training.some(c => trainedNow(c, now))
  // 本室有多只悟空时上下排成一列：每只先是一行，点哪只展开哪只。进门先展开第一只还没修炼的
  const [picked, setPicked] = useState<string | null>(() => (contracts.find(c => due(c, now) > 0) ?? contracts[0])?.id ?? null)
  const open = contracts.some(c => c.id === picked) ? picked : contracts[0]?.id ?? null
  // 这只练完了、本室还有没练的：停一下让你看完练成的那一刻，然后自动换到下一只待修炼的（还是要你亲手按）
  const openDue = contracts.some(c => c.id === open && due(c, now) > 0)
  const last = useRef({ id: open, due: openDue })
  const nextDue = contracts.find(c => c.id !== open && due(c, now) > 0)?.id
  useEffect(() => {
    // 只认「同一只从待修炼变成已修炼」；自己点开别的不算
    const finished = last.current.id === open && last.current.due && !openDue
    last.current = { id: open, due: openDue }
    if (!finished || !nextDue) return
    const id = setTimeout(() => setPicked(nextDue), 1900)
    return () => clearTimeout(id)
  }, [open, openDue, nextDue])
  const dueCount = contracts.filter(c => due(c, now) > 0).length
  const idleText = !training.length ? (contracts.some(c => phase(c, now) === '待缴罚款') ? '修炼完成 · 待缴罚款' : '修炼完成 · 待召唤') : rule.days > 1 ? '今日尚未修炼 · 静候运功' : '尚未修炼 · 静候运功'

  return <div className="house-overview flex flex-col gap-4">
    <PageBar title={room.room} back="/house" />
    <BanNotice />
    <section aria-label={`${rule.name}修炼之境`} className="cultivation-current">
      <CultivationVideo key={`${stage}-${contracts.length > 0}`} stage={stage} locked={!contracts.length} empty={!state.contracts.length} active={active} idleText={idleText} />
    </section>

    {contracts.length > 0 && <section aria-label="本室悟空">
      {contracts.length > 1 && <p className="mb-2 text-center text-[12px] text-stone-400">本室共 {contracts.length} 只 · {dueCount > 0 ? `待修炼 ${dueCount} 只` : '今日都已修炼'} · 往下滑，点哪只展开哪只</p>}
      <div className="flex flex-col gap-2.5">{contracts.map((c, i) => contracts.length === 1 || c.id === open ? <ContractSlip key={c.id} contract={c} compact={contracts.length > 1} /> : <SlipRow key={c.id} contract={c} index={i + 1} now={now} onOpen={() => setPicked(c.id)} />)}</div>
    </section>}

    <p role="status" aria-live="polite" className="min-h-4 text-center text-[12px] leading-5 text-amber-100/80"><PeachText>{message || `${room.room} · 修炼有时，传承有序。`}</PeachText></p>


  </div>
}

/** 收起时的一行：第几只、哪天召唤的、现在的修炼值、今天练了没有。点一下展开 */
function SlipRow({ contract: c, index, now, onOpen }: { contract: Contract; index: number; now: number; onOpen: () => void }) {
  const status = phase(c, now)
  const waiting = due(c, now) > 0
  const matched = !!liveTradeFor(useProduct().state?.trades ?? [], c.id)
  const fined = status === '待缴罚款'
  const label = status === '修炼中' ? (waiting ? '待修炼' : '已修炼 ✓') : status === '传承完成' ? '待确认收款' : status === '传承中' && !matched ? '待召唤' : status
  return <button type="button" onClick={onOpen} className={`slip-row ${waiting || fined ? 'is-due' : ''}`} aria-expanded={false}>
    <span className="slip-row-no num">{index}</span>
    <span className="min-w-0 flex-1 text-left"><span className="block truncate font-display text-[14px] font-semibold text-[var(--gold-100)]">{RULES[c.stage].name}</span><span className="block text-[12px] text-stone-400">{dateTime(c.started)} 召唤</span></span>
    <span className="text-right"><span className="num block text-[14px] font-semibold text-[#ffd27a]" data-no-i18n>{money(liveCents(c, now))}</span><span className={`house-chip ${waiting || fined ? 'is-due' : ''}`}>{label}</span></span>
    <ChevronDown className="size-4 shrink-0 text-[var(--gold-200)]" aria-hidden />
  </button>
}
