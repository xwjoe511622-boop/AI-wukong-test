'use client'

import { useEffect, useRef, useState } from 'react'
import { money } from '@/lib/cultivation-preview'
import { useSound } from '@/lib/sound'
import { PeachIcon } from './peach'
import { useProduct } from './product-provider'
import { useRouter } from 'next/navigation'
import { queueIncome } from '@/lib/income-fly'

/** 硬币的厚度：正反两面之间叠几层金色圆片，翻转时能看到侧边 */
const EDGE_LAYERS = 12
const END_MS = 2900

/** 从 from 滚到 to：先快后慢，每次跳数时轻轻一弹 */
function useRoll(from: number, to: number, startMs: number, durMs: number) {
  const [v, setV] = useState(from)
  useEffect(() => {
    let raf = 0
    const t0 = performance.now() + startMs
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / durMs))
      setV(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [from, to, startMs, durMs])
  return v
}

/**
 * 到账反馈（领取团队奖励、确认收款成功时）：
 * 1. 金色「悟」字硬币从小飞到中间，3D 翻转，落地翻到 ✓，背后放射金光、光点（0~1.3 秒）
 * 2. 「· 领取成功 ·」、金额滚动、本次消耗蟠桃（1.3~2.3 秒）
 * 3. 约 2.9 秒后跳到「我的」页：硬币飞进「我的乾坤袋」的 USDT 余额，余额跳着涨上去（见 income-landing.tsx）
 * 点一下也能提前跳过去；系统开了「减少动态效果」就直接显示结果。
 * 音效：硬币落地「叮」，落进乾坤袋时再响一次金币声，跟着站内声音开关走。
 */
export function IncomeBurst({ cents, title, costCents = 0, onDone }: { cents: number; title: string; costCents?: number; onDone: () => void }) {
  const { play } = useSound()
  const { state } = useProduct()
  // 动画开始时钱已经进了乾坤袋：余额从「到账前」滚到「到账后」
  const [after] = useState(() => state?.usdt ?? cents)
  const before = Math.max(0, after - cents)
  const reduce = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const shown = useRoll(0, cents, reduce ? 0 : 1600, reduce ? 1 : 650)
  const router = useRouter()
  const finished = useRef(false)
  const done = useRef(() => {})
  // 结束：把到账交给「我的乾坤袋」接住，再跳过去
  done.current = () => {
    if (finished.current) return
    finished.current = true
    queueIncome({ cents, before })
    // 先跳页：动画一直盖着，直到「我的」页出来（原页面卸载时动画跟着消失），中间不会露出原页面
    router.push('/me')
    setTimeout(() => onDone(), 1500)
  }
  const ref = useRef<HTMLDialogElement>(null)
  // 用 showModal 放到最上层：在领取弹框里也能盖在弹框上面
  useEffect(() => { const node = ref.current; try { node?.showModal() } catch { /* 已经打开 */ } return () => node?.close() }, [])
  useEffect(() => {
    if (reduce) { play('coins'); const t = setTimeout(() => done.current(), 2200); return () => clearTimeout(t) }
    const timers = [setTimeout(() => play('coins'), 1150), setTimeout(() => done.current(), END_MS)]
    return () => timers.forEach(clearTimeout)
  }, [play, reduce])

  return <dialog ref={ref} className={`income-burst ${reduce ? 'is-still' : ''}`} aria-label={title} onCancel={e => { e.preventDefault(); done.current() }} onClick={() => done.current()}>
    <div className="income-burst-stage" aria-hidden>
      <span className="income-rays" />
      <span className="income-ring" />
      {Array.from({ length: 14 }, (_, i) => <span key={i} className="income-spark" style={{ '--a': `${i * 25.7 + (i % 3) * 9}deg`, '--d': `${70 + (i * 37) % 60}px`, '--i': i } as React.CSSProperties} />)}
      <div className="coin3d-drop">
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
    </div>
    <p className="income-title"><span aria-hidden>·</span>{title}<span aria-hidden>·</span></p>
    <p className="income-amount num text-gold" data-no-i18n>+{money(shown)}<span className="unit">USDT</span></p>
    {costCents > 0 && <p className="income-cost">本次消耗 <span className="num" data-no-i18n>{money(costCents)}</span> <PeachIcon size={14} /></p>}
  </dialog>
}
