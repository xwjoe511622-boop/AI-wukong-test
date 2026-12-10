'use client'

import { useEffect, useRef } from 'react'
import { Bot, Clock, ShieldCheck, Receipt, X } from 'lucide-react'
import { AI_CUSTODY_FEE_PCT } from '@/lib/game-data'

/**
 * 「AI Agent · 悟空分身」说明卡：按钮旁边的「?」点开。
 * 只讲它真正做的事——每天按时自动修炼、不漏一天；不承诺提高收益。
 */
export function AgentIntro({ onClose }: { onClose: () => void }) {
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
      <li><ShieldCheck className="size-4 shrink-0" aria-hidden /><div><strong>不再延期</strong><span>从启动那一刻起连续修满，不会因漏修而推迟完成。</span></div></li>
      <li><Receipt className="size-4 shrink-0" aria-hidden /><div><strong>按结果收费</strong><span>现在只一次付清余下天数的修炼蟠桃；AI Agent 服务费在传承结算时才收取，为这只悟空全部修炼增长的 {AI_CUSTODY_FEE_PCT}%。</span></div></li>
    </ul>
    <p className="agent-intro-foot">启动后不可撤回。之前已经延期的天数，仍需缴纳罚款。AI Agent 只负责按时修炼，不改变修炼加成。</p>
    <button type="button" autoFocus className="btn-gold mt-4 w-full text-sm" onClick={onClose}>知道了</button>
  </dialog>
}
