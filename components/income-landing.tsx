'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { takeIncome, type PendingIncome } from '@/lib/income-fly'
import { useSound } from '@/lib/sound'

/**
 * 「我的乾坤袋」接住到账：硬币从屏幕中间飞进 USDT 余额，卡片一弹、飘出 +金额，余额跳着涨上去。
 * 返回要显示的 USDT 余额（动画期间是滚动中的数字，平时就是真实余额）。
 */
export function useIncomeLanding(usdt: number, target: RefObject<HTMLElement | null>, card: RefObject<HTMLElement | null>, enabled: boolean) {
  const [job] = useState<PendingIncome | null>(() => typeof window === 'undefined' || !enabled ? null : takeIncome())
  const [shown, setShown] = useState<number | null>(job ? job.before : null)
  const [flying, setFlying] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null)
  const [plus, setPlus] = useState(false)
  const { play } = useSound()
  const started = useRef(false)

  useEffect(() => {
    if (!job || started.current) return
    started.current = true
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const el = card.current
    el?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    const timers: ReturnType<typeof setTimeout>[] = []
    let raf = 0
    const roll = () => {
      const from = job.before, to = from + job.cents, t0 = performance.now()
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / 1100)
        setShown(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))))
        if (p < 1) raf = requestAnimationFrame(tick); else timers.push(setTimeout(() => setShown(null), 400))
      }
      raf = requestAnimationFrame(tick)
    }
    if (reduce) { roll(); return () => cancelAnimationFrame(raf) }
    // 等滚动停下再起飞：从屏幕中间飞到 USDT 数字上
    timers.push(setTimeout(() => {
      const r = target.current?.getBoundingClientRect()
      if (!r) { roll(); return }
      const x = window.innerWidth / 2, y = window.innerHeight * 0.38
      setFlying({ x, y, dx: r.left + r.width / 2 - x, dy: r.top + r.height / 2 - y })
      timers.push(setTimeout(() => {
        setFlying(null); setPlus(true); play('coins')
        el?.classList.remove('is-receiving'); void el?.offsetWidth; el?.classList.add('is-receiving')
        roll()
        timers.push(setTimeout(() => { setPlus(false); el?.classList.remove('is-receiving') }, 1600))
      }, 720))
    }, 450))
    return () => { timers.forEach(clearTimeout); cancelAnimationFrame(raf) }
  }, [job, card, target, play])

  const overlay = flying && typeof document !== 'undefined' ? createPortal(<div className="income-fly" aria-hidden style={{ left: flying.x, top: flying.y, '--dx': `${flying.dx}px`, '--dy': `${flying.dy}px` } as React.CSSProperties}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/assets/coin/coin-back.webp" alt="" />
  </div>, document.body) : null
  return { usdtShown: shown ?? usdt, rolling: shown !== null, plus: plus && job ? job.cents : 0, overlay }
}
