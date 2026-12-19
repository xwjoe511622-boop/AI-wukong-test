'use client'

import Link from 'next/link'
import { ArrowUpRight, Check, ChevronRight, Flame, Sparkles, Wallet, X, type LucideIcon } from 'lucide-react'
import { GUIDE_STEPS, guideProgress, type GuideStepId } from '@/lib/guide'
import { PeachIcon } from './peach'
import { useProduct } from './product-provider'

const ICONS: Record<GuideStepId, LucideIcon | null> = { deposit: Wallet, buy: null, summon: Sparkles, pay: ArrowUpRight, train: Flame }
function StepIcon({ id }: { id: GuideStepId }) {
  const Icon = ICONS[id]
  return Icon ? <Icon className="size-4" aria-hidden /> : <PeachIcon size={16} />
}

/**
 * 首页「新手指引」进度卡：5 个圆点一排，做完打勾；下面一行是下一步要做的事和按钮。
 * 新用户才显示：第一只悟空开始修炼（5 步都做完）后自动消失；也能点右上角关掉。
 */
export function GuideCard() {
  const { state, ready, guest, act } = useProduct()
  if (!ready || guest || !state || state.guideHidden) return null
  const { done, count, current } = guideProgress(state)
  if (current < 0) return null
  const next = GUIDE_STEPS[current]
  return <section className="guide-card" aria-labelledby="guide-title">
    <div className="flex items-center justify-between">
      <h3 id="guide-title" className="guide-card-title">新手指引 <span>已完成 {count}/{GUIDE_STEPS.length}</span></h3>
      <button type="button" className="guide-card-close" aria-label="关闭新手指引" onClick={() => act({ type: 'hide-guide' })}><X className="size-3.5" aria-hidden /></button>
    </div>
    <ol className="guide-dots">{GUIDE_STEPS.map((s, i) => <li key={s.id} className={done[i] ? 'is-done' : i === current ? 'is-current' : ''} aria-current={i === current ? 'step' : undefined}>
      <span className="guide-dot">{done[i] ? <Check className="size-4" aria-hidden /> : <StepIcon id={s.id} />}</span>
      <span className="guide-dot-label">{s.short}</span>
    </li>)}</ol>
    <Link href={next.href ?? '/me/encyclopedia#guide'} className="guide-next">
      <span className="min-w-0 flex-1"><span className="guide-next-label">下一步 · {next.title[0]}</span><span className="guide-next-text">{next.text[0]}</span></span>
      <span className="guide-next-cta">{next.cta?.[0] ?? '查看'}<ChevronRight className="size-3.5" aria-hidden /></span>
    </Link>
  </section>
}

/**
 * 竖排的 5 步：悟空百科「新手流程」和客服中心的流程卡片用。
 * 有存档时做过的步骤打勾；highlight 是客服回答里要突出的那一步。
 */
export function GuideList({ en = false, highlight, compact, detailHref }: { en?: boolean; highlight?: GuideStepId | null; compact?: boolean; detailHref?: string }) {
  const { state, guest } = useProduct()
  const { done } = guideProgress(guest ? null : state)
  const t = (p: [string, string]) => en ? p[1] : p[0]
  return <div className={`guide-list ${compact ? 'is-compact' : ''}`}>
    <ol>{GUIDE_STEPS.map((s, i) => <li key={s.id} className={`${done[i] ? 'is-done' : ''} ${highlight === s.id ? 'is-highlight' : ''}`}>
      <span className="guide-num">{done[i] ? <Check className="size-3.5" aria-hidden /> : i + 1}</span>
      <span className="min-w-0 flex-1">
        <span className="guide-step-title"><StepIcon id={s.id} />{t(s.title)}</span>
        {!compact && <span className="guide-step-text">{t(s.text)}</span>}
      </span>
      {s.href && s.cta && <Link href={s.href} className="guide-step-cta">{t(s.cta)}<ChevronRight className="size-3.5" aria-hidden /></Link>}
    </li>)}</ol>
    {detailHref && <Link href={detailHref} className="guide-detail">{en ? 'See details' : '查看详细说明'}<ChevronRight className="size-3.5" aria-hidden /></Link>}
  </div>
}
