'use client'

import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { PIN_LENGTH } from '@/lib/pay-pin'

/**
 * 6 位支付密码输入：六个格子，输入的数字显示成圆点。
 * 右下角的小眼睛可以切换显示/隐藏数字（默认隐藏）。
 * 实际输入框是一个透明的数字输入框盖在格子上，手机上会弹出数字键盘；输满 6 位自动回调 onComplete。
 */
export function PinInput({ value, onChange, onComplete, label, autoFocus = true, disabled = false, error = false }: { value: string; onChange: (next: string) => void; onComplete?: (pin: string) => void; label: string; autoFocus?: boolean; disabled?: boolean; error?: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  const [show, setShow] = useState(false)
  useEffect(() => { if (autoFocus && !disabled) ref.current?.focus() }, [autoFocus, disabled])
  return <div className="pin-wrap"><div className={`pin-input ${error ? 'is-error' : ''} ${disabled ? 'is-disabled' : ''}`} onClick={() => ref.current?.focus()}>
    <input
      ref={ref}
      aria-label={label}
      value={value}
      disabled={disabled}
      inputMode="numeric"
      pattern="[0-9]*"
      autoComplete="off"
      maxLength={PIN_LENGTH}
      data-no-i18n
      onChange={e => {
        const next = e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH)
        onChange(next)
        if (next.length === PIN_LENGTH) onComplete?.(next)
      }}
    />
    {Array.from({ length: PIN_LENGTH }, (_, i) => <span key={i} aria-hidden data-filled={(!show && i < value.length) || undefined} data-now={i === value.length && !disabled || undefined} data-no-i18n>{show ? value[i] ?? '' : ''}</span>)}
  </div>
  <button type="button" className="pin-eye" aria-pressed={show} onMouseDown={e => e.preventDefault()} onClick={() => { setShow(v => !v); ref.current?.focus() }}>
    {show ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}{show ? '隐藏密码' : '显示密码'}
  </button></div>
}
