'use client'

import { useEffect, useRef, useState } from 'react'
import { money } from '@/lib/cultivation-preview'
import { useSound } from '@/lib/sound'
import { PeachIcon } from './peach'

/** 硬币的厚度：正反两面之间叠几层金色圆片，翻转时能看到侧边 */
const EDGE_LAYERS = 12

/**
 * 到账反馈（领取团队奖励、确认收款成功时），照参考视频做：
 * 一枚金色「悟」字硬币从小飞到中间，3D 翻转两圈半，落地翻到 ✓ 那一面；
 * 落地时背后放射金光、一圈光环、飘出金色光点；接着出现「· 领取成功 ·」、金色大字金额、「本次消耗 X 蟠桃」。
 * 约 3 秒自动结束，点一下也能跳过；系统开了「减少动态效果」就直接显示 ✓ 和金额。
 * 音效：一声「叮」加金币落袋声，跟着站内声音开关走。
 */
export function IncomeBurst({ cents, title, costCents = 0, onDone }: { cents: number; title: string; costCents?: number; onDone: () => void }) {
  const { play } = useSound()
  const [shown, setShown] = useState(0)
  const done = useRef(onDone)
  done.current = onDone
  const ref = useRef<HTMLDialogElement>(null)
  // 用 showModal 放到最上层：在领取弹框里也能盖在弹框上面
  useEffect(() => { const node = ref.current; try { node?.showModal() } catch { /* 已经打开 */ } return () => node?.close() }, [])
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) { play('coins'); setShown(cents); const t = setTimeout(() => done.current(), 1800); return () => clearTimeout(t) }
    // 硬币落地的那一刻（1.25 秒）响音效
    const ding = setTimeout(() => play('coins'), 1150)
    let raf = 0
    const start = performance.now() + 1600 // 文字出来后数字再滚
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start) / 650))
      setShown(Math.round(cents * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const end = setTimeout(() => done.current(), 3300)
    return () => { cancelAnimationFrame(raf); clearTimeout(end); clearTimeout(ding) }
  }, [cents, play])

  return <dialog ref={ref} className="income-burst" aria-label={title} onCancel={e => { e.preventDefault(); done.current() }} onClick={() => done.current()}>
    <div className="income-burst-stage" aria-hidden>
      <span className="income-rays" />
      <span className="income-ring" />
      {Array.from({ length: 14 }, (_, i) => <span key={i} className="income-spark" style={{ '--a': `${i * 25.7 + (i % 3) * 9}deg`, '--d': `${70 + (i * 37) % 60}px`, '--i': i } as React.CSSProperties} />)}
      <div className="coin3d-wrap">
        <div className="coin3d">
          {Array.from({ length: EDGE_LAYERS }, (_, i) => <span key={i} className="coin3d-edge" style={{ '--z': `${(i / (EDGE_LAYERS - 1) - 0.5) * 10}px` } as React.CSSProperties} />)}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/coin/coin-front.webp" alt="" className="coin3d-face is-front" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/coin/coin-back.webp" alt="" className="coin3d-face is-back" />
        </div>
      </div>
    </div>
    <p className="income-title"><span aria-hidden>·</span>{title}<span aria-hidden>·</span></p>
    <p className="income-amount num text-gold" data-no-i18n>+{money(shown)}<span className="unit">USDT</span></p>
    {costCents > 0 && <p className="income-cost">本次消耗 <span className="num" data-no-i18n>{money(costCents)}</span> <PeachIcon size={14} /></p>}
  </dialog>
}
