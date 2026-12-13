'use client'

import { useEffect, useRef } from 'react'
import { Bot, Clock, ShieldCheck, Receipt, X } from 'lucide-react'
import { AI_CUSTODY_FEE_PCT } from '@/lib/game-data'
import { money } from '@/lib/cultivation-preview'
import { PeachValue } from './peach-value'

/**
 * 「AI Agent · 悟空分身」召唤面板：点修炼室里的「召唤分身」弹出。
 * 上半部分讲它真正做的事——每天按时自动修炼、不漏一天；不承诺提高收益。
 * 下半部分是这只悟空的费用，确认后召唤。
 */
export type AgentOffer = { days: string; cost: number; fee: number; short: boolean; onConfirm: () => void }
export function AgentIntro({ onClose, offer }: { onClose: () => void; offer?: AgentOffer }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  return <dialog ref={ref} aria-labelledby="agent-intro-title" onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }} className="cultivation-dialog agent-intro">
    <button type="button" onClick={onClose} aria-label="关闭" className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    <div className="agent-intro-mark" aria-hidden><Bot className="size-7" /></div>
    <p className="agent-intro-kicker">AI AGENT</p>
    <h2 id="agent-intro-title" className="agent-intro-title">悟空分身</h2>
    <p className="agent-intro-lead">悟空以一缕神识，化出一道由 AI 驱动的分身，这就是你的专属 AI Agent。</p>
    <p className="agent-intro-lead">它将接管这只悟空余下的修炼：每日准时运功，自动完成，一天不漏，直到修满、进入传承。</p>
    <ul className="agent-intro-list">
      <li><Clock className="size-4 shrink-0" aria-hidden /><div><strong>全天候自动执行</strong><span>每天按时修炼，你不必再每天回来。</span></div></li>
      <li><ShieldCheck className="size-4 shrink-0" aria-hidden /><div><strong>不再延期</strong><span>从召唤那一刻起连续修满，不会因漏修而推迟完成。</span></div></li>
      <li><Receipt className="size-4 shrink-0" aria-hidden /><div><strong>按结果收费</strong><span>现在只一次付清余下天数的修炼蟠桃；AI Agent 服务费在传承结算时才收取，为这只悟空全部修炼增长的 {AI_CUSTODY_FEE_PCT}%。</span></div></li>
    </ul>
    <p className="agent-intro-foot">召唤后不可撤回。之前已经延期的天数，仍需缴纳罚款。AI Agent 只负责按时修炼，不改变修炼加成。</p>
    {offer ? <>
      <dl className="cultivation-facts agent-intro-facts">
        <div><dt>分身修炼天数</dt><dd>余下 {offer.days} 天</dd></div>
        <div><dt>现在一次消耗</dt><dd>{offer.cost > 0 ? <PeachValue cents={offer.cost} size="xs" /> : '不消耗'}</dd></div>
        <div><dt>{`AI Agent 服务费（全部修炼增长的 ${AI_CUSTODY_FEE_PCT}%，传承结算时扣）`}</dt><dd data-no-i18n>{`−${money(offer.fee)} USDT`}</dd></div>
      </dl>
      {offer.short && <p className="mt-2 text-center text-xs text-[#f0a58a]">蟠桃不足，暂时召唤不了分身。</p>}
      <div className="mt-4 flex gap-2"><button type="button" autoFocus className="cultivation-primary flex-1" disabled={offer.short} onClick={offer.onConfirm}>召唤分身</button><button type="button" className="cultivation-secondary flex-1" onClick={onClose}>再想想</button></div>
    </> : <button type="button" autoFocus className="btn-gold mt-4 w-full text-sm" onClick={onClose}>知道了</button>}
  </dialog>
}
