'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { LEVEL_BY_ID } from '@/lib/game-data'
import { castEnd, matchAt, matchStage, resultAt } from '@/lib/summon-preview'
import { useProduct } from './product-provider'


/** 不在这个仙境页时：顶部滑下一条横幅。即将开启 / 召唤已开启（倒计时内去确认召唤）/ 已召唤等结果 */
export function MatchBanner() {
  const { state, now, ready } = useProduct()
  const pathname = usePathname()
  const search = useSearchParams()
  if (!ready || !state) return null
  const entry = state.entries.filter(e => matchStage(e, now)).sort((a, b) => a.deadline - b.deadline)[0]
  if (!entry) return null
  // 仙境页本身已经在演，不重复
  if (pathname === '/world' && search.get('stage') === entry.stage) return null
  const stage = matchStage(entry, now)
  const name = LEVEL_BY_ID[entry.stage].name
  const mmss = (ms: number) => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
  return <div className="pointer-events-none fixed inset-x-0 top-0 z-[55] mx-auto w-full max-w-[480px] pt-[env(safe-area-inset-top)]">
    <Link href={`/world?stage=${entry.stage}#summon-action`} className={`match-banner ${stage === 'cast' ? 'is-cast' : ''}`}>
      <span className="match-banner-dot" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{stage === 'soon' ? `${name} · ${Math.max(0, Math.ceil((matchAt(entry) - now) / 1000))} 秒后召唤开启` : stage === 'cast' ? `${name} · 召唤已开启 · ${mmss(castEnd(entry) - now)} 内确认召唤` : `${name} · 已确认召唤 · ${mmss(resultAt(entry) - now)} 后公布结果`}</span>
      <span className="flex shrink-0 items-center text-[var(--gold-200)]">{stage === 'cast' ? '去召唤' : '去看'}<ChevronRight className="size-3.5" aria-hidden /></span>
    </Link>
  </div>
}
