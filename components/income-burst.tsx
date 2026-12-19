'use client'

import { useEffect, useRef, useState } from 'react'
import { money } from '@/lib/cultivation-preview'
import { useSound } from '@/lib/sound'
import { Wallet } from 'lucide-react'

/**
 * 到账反馈（确认收款、领取团队奖励成功时）：几枚 USDT 金币飞进乾坤袋，袋子晃一下，
 * 金额从 0 滚到到账数，同时一声「叮」加金币落袋声（跟着站内声音开关走）。
 * 约 1.6 秒自动结束，点一下也能跳过；系统开了「减少动态效果」就只显示金额。
 * 克制为主：不放烟花、不撒钱。
 */
export function IncomeBurst({ cents, label, onDone }: { cents: number; label: string; onDone: () => void }) {
  const { play } = useSound()
  const [shown, setShown] = useState(0)
  const done = useRef(onDone)
  const ref = useRef<HTMLDialogElement>(null)
  // 用 showModal 放到最上层：在领取弹框里也能盖在弹框上面
  useEffect(() => { const node = ref.current; try { node?.showModal() } catch {} ; return () => node?.close() }, [])
  done.current = onDone
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    play('coins')
    if (reduce) { setShown(cents); const t = setTimeout(() => done.current(), 1200); return () => clearTimeout(t) }
    let raf = 0
    const start = performance.now() + 450 // 金币先飞，数字后滚
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start) / 700))
      setShown(Math.round(cents * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const end = setTimeout(() => done.current(), 1800)
    return () => { cancelAnimationFrame(raf); clearTimeout(end) }
  }, [cents, play])
  return <dialog ref={ref} className="income-burst" aria-label="到账" onCancel={e => { e.preventDefault(); done.current() }} onClick={() => done.current()}>
    <div className="income-burst-stage">
      {Array.from({ length: 7 }, (_, i) => <img key={i} src="/assets/usdt.svg" alt="" aria-hidden className="income-coin" style={{ '--i': i, '--x': `${(i - 3) * 34}px` } as React.CSSProperties} />)}
      <div className="income-bag" aria-hidden><Wallet className="size-9" strokeWidth={1.6} /><span>乾坤袋</span></div>
    </div>
    <p className="income-amount"><span className="num" data-no-i18n>+{money(shown)}</span> USDT</p>
    <p className="income-label">{label}</p>
  </dialog>
}
