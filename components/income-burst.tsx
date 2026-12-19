'use client'

import { useEffect, useRef, useState } from 'react'
import { money } from '@/lib/cultivation-preview'
import { useSound } from '@/lib/sound'
import { PeachIcon } from './peach'
import { useProduct } from './product-provider'

/** 硬币的厚度：正反两面之间叠几层金色圆片，翻转时能看到侧边 */
const EDGE_LAYERS = 12
const END_MS = 4700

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

/** 乾坤袋小图标：金色锦囊，束口带结 */
function BagIcon() {
  return <svg viewBox="0 0 48 48" className="income-bag-icon" aria-hidden>
    <defs>
      <linearGradient id="bag-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0b0" /><stop offset=".45" stopColor="#f3c14f" /><stop offset="1" stopColor="#9a5d12" /></linearGradient>
      <linearGradient id="bag-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b3261e" /><stop offset="1" stopColor="#5e0f0b" /></linearGradient>
    </defs>
    <path d="M17 15c-7 5-11 12-11 19 0 7 7 10 18 10s18-3 18-10c0-7-4-14-11-19z" fill="url(#bag-red)" stroke="url(#bag-gold)" strokeWidth="2" />
    <path d="M15 11c3 2 6 3 9 3s6-1 9-3l-2 5H17z" fill="url(#bag-gold)" />
    <path d="M16 16h16" stroke="url(#bag-gold)" strokeWidth="3" strokeLinecap="round" />
    <circle cx="24" cy="31" r="6.5" fill="none" stroke="url(#bag-gold)" strokeWidth="1.6" />
    <path d="M24 26.5v9M20.5 29h7M21 33h6" stroke="url(#bag-gold)" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
}

/**
 * 到账反馈（领取团队奖励、确认收款成功时）：
 * 1. 金色「悟」字硬币从小飞到中间，3D 翻转，落地翻到 ✓，背后放射金光、光点（0~1.3 秒）
 * 2. 「· 领取成功 ·」、金额滚动、本次消耗蟠桃（1.3~2.3 秒）
 * 3. 硬币缩小落进下方的「乾坤袋」余额卡，卡片一弹、金光一闪，飘出「+金额」，USDT 余额滚动增长（2.6~4.2 秒）
 * 约 4.7 秒自动结束，点一下也能跳过；系统开了「减少动态效果」就直接显示结果。
 * 音效：硬币落地「叮」，落袋时再响一次金币声，跟着站内声音开关走。
 */
export function IncomeBurst({ cents, title, costCents = 0, onDone }: { cents: number; title: string; costCents?: number; onDone: () => void }) {
  const { play } = useSound()
  const { state } = useProduct()
  // 动画开始时钱已经进了乾坤袋：余额从「到账前」滚到「到账后」
  const [after] = useState(() => state?.usdt ?? cents)
  const before = Math.max(0, after - cents)
  const reduce = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const shown = useRoll(0, cents, reduce ? 0 : 1600, reduce ? 1 : 650)
  const balance = useRoll(before, after, reduce ? 0 : 3150, reduce ? 1 : 900)
  const done = useRef(onDone)
  done.current = onDone
  const ref = useRef<HTMLDialogElement>(null)
  // 用 showModal 放到最上层：在领取弹框里也能盖在弹框上面
  useEffect(() => { const node = ref.current; try { node?.showModal() } catch { /* 已经打开 */ } return () => node?.close() }, [])
  useEffect(() => {
    if (reduce) { play('coins'); const t = setTimeout(() => done.current(), 2200); return () => clearTimeout(t) }
    const timers = [setTimeout(() => play('coins'), 1150), setTimeout(() => play('coins'), 3100), setTimeout(() => done.current(), END_MS)]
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
    {/* 乾坤袋余额卡：硬币落进来，余额跳动增长 */}
    <div className="income-bag">
      <BagIcon />
      <div className="min-w-0">
        <p className="income-bag-label">乾坤袋 · USDT 余额</p>
        <p className="income-bag-value num" data-no-i18n><span key={balance} className="income-bag-digits">{money(balance)}</span></p>
      </div>
      <span className="income-bag-plus num" data-no-i18n>+{money(cents)}</span>
    </div>
  </dialog>
}
