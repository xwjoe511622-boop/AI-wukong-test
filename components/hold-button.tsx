'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { chargeVibration, emitCharge } from '@/lib/charge'
import { useSound } from '@/lib/sound'

/** 按住运功多久算完成（毫秒） */
export const HOLD_MS = 1400

/**
 * 按住才生效的按钮：按满 ms 触发 onDone，中途松手不算。
 * charge：单只修炼时打开——按住的每一刻都把进度广播给修炼之境的画面（聚光、收圈、震动），
 * 并配上一路上扬的蓄力声和越来越密的手机震动；松手就泄掉。一键修炼多只时不开，保持干脆。
 */
export function HoldButton({ onDone, disabled, children, holdingText = '运功中…', className = '', label, ms = HOLD_MS, charge = false }: { onDone: () => void; disabled?: boolean; children: ReactNode; holdingText?: string; className?: string; label?: string; ms?: number; charge?: boolean }) {
  const sound = useSound()
  const [holding, setHolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const raf = useRef(0)
  const hush = useRef<((how: 'done' | 'cancel') => void) | null>(null)
  const done = useRef(onDone)
  done.current = onDone
  const buzz = (pattern: number | number[]) => { try { navigator.vibrate?.(pattern) } catch {} }
  const stopCharge = (how: 'done' | 'cancel') => {
    cancelAnimationFrame(raf.current)
    if (!charge) return
    hush.current?.(how); hush.current = null
    emitCharge(how); buzz(how === 'done' ? [0, 0, 130] : 0)
  }
  const finish = () => { setHolding(false); stopCharge('done'); done.current() }
  const press = () => {
    if (disabled || timer.current) return
    sound.play('tap'); setHolding(true)
    timer.current = setTimeout(() => { timer.current = null; finish() }, ms)
    if (!charge) return
    const started = performance.now()
    const tick = () => { emitCharge(Math.min(1, (performance.now() - started) / ms)); raf.current = requestAnimationFrame(tick) }
    tick(); hush.current = sound.charge(ms / 1000); buzz(chargeVibration(ms))
  }
  const release = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; stopCharge('cancel') } setHolding(false) }
  useEffect(() => () => { if (timer.current) { clearTimeout(timer.current); cancelAnimationFrame(raf.current); hush.current?.('cancel'); if (charge) emitCharge('cancel') } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <button type="button" className={`cultivation-primary slip-hold flex w-full items-center justify-center gap-1.5 ${holding ? 'is-holding' : ''} ${className}`} style={{ '--hold': `${ms}ms` } as CSSProperties} disabled={disabled} aria-label={label}
    onPointerDown={e => { if (e.button === 0) press() }} onPointerUp={release} onPointerLeave={release} onPointerCancel={release} onContextMenu={e => e.preventDefault()}
    onClick={e => { if (e.detail === 0 && !disabled) finish() }}>
    <span className="slip-hold-fill" aria-hidden />
    <span className="relative flex items-center gap-1.5">{holding ? holdingText : children}</span>
  </button>
}
