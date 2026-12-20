'use client'

import type { Contract } from '@/lib/cultivation-preview'
type Stage = Contract['stage']
import { PeachValue } from './peach-value'

/** 召唤法阵：两圈刻度 + 两个三角，慢慢转 */
function SummonRing() {
  return <svg viewBox="0 0 100 100" className="agent-ring" aria-hidden>
    <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth=".8" opacity=".9" />
    <circle cx="50" cy="50" r="41" fill="none" stroke="currentColor" strokeWidth="2.2" strokeDasharray="1.2 3.2" opacity=".8" />
    <circle cx="50" cy="50" r="33" fill="none" stroke="currentColor" strokeWidth=".6" opacity=".7" />
    <polygon points="50,9 85.5,70.5 14.5,70.5" fill="none" stroke="currentColor" strokeWidth=".6" opacity=".55" />
    <polygon points="50,91 14.5,29.5 85.5,29.5" fill="none" stroke="currentColor" strokeWidth=".6" opacity=".55" />
  </svg>
}

/** 本体 + 一道发光的分身，背后是金色法阵；跟着这只悟空的阶段换立绘 */
function SummonArt({ stage, on = false }: { stage: Stage; on?: boolean }) {
  const art = `/assets/characters/${stage}.webp`
  return <div className={`agent-art ${on ? 'is-on' : ''}`} aria-hidden>
    <SummonRing />
    <span className="agent-art-body" style={{ backgroundImage: `url(${art})` }} />
    <span className="agent-art-clone" style={{ backgroundImage: `url(${art})` }} />
  </div>
}

/**
 * 悟空分身卡片（修炼室里「按住修炼」下面）：
 * 不管前面自己修了几天，只要还有没修的天数，就能召唤分身替你修完余下的天数。
 */
export function AgentSummonCard({ stage, days, cost, onSummon }: { stage: Stage; days: number; cost: number; onSummon: () => void }) {
  return <div className="agent-card">
    <button type="button" className="agent-card-top" onClick={onSummon} aria-label="了解并召唤悟空分身">
      <SummonArt stage={stage} />
      <span className="agent-card-text">
        <span className="agent-card-title">悟空分身<span className="agent-card-tag">AI Agent</span></span>
        <span className="agent-card-desc">化出一道分身，每日准时运功<br />替你修完余下 <b>{days}</b> 天</span>
      </span>
    </button>
    <button type="button" className="cultivation-primary agent-card-cta" onClick={onSummon}>召唤分身{cost > 0 && <> · <PeachValue cents={cost} size="sm" /></>}</button>
  </div>
}

/** 已召唤分身：卡片变成状态，分身发光呼吸 */
export function AgentOnCard({ stage, left }: { stage: Stage; left: number }) {
  return <div className="agent-card is-on" role="status">
    <div className="agent-card-top">
      <SummonArt stage={stage} on />
      <span className="agent-card-text">
        <span className="agent-card-title">悟空分身修炼中<span className="agent-card-tag">AI Agent</span></span>
        <span className="agent-card-desc">每日自动运功，直到修满<br />{left > 0 ? <>还剩 <b>{left}</b> 天</> : '今天是最后一天'}</span>
      </span>
    </div>
  </div>
}
