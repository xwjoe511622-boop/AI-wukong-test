'use client'

import { useEffect, useRef } from 'react'
import { PIN_LENGTH } from '@/lib/pay-pin'

/**
 * 6 位支付密码输入：六个格子，输入的数字显示成圆点。
 * 实际输入框是一个透明的数字输入框盖在格子上，手机上会弹出数字键盘；输满 6 位自动回调 onComplete。
 */
export function PinInput({ value, onChange, onComplete, label, autoFocus = true, disabled = false, error = false }: { value: string; onChange: (next: string) => void; onComplete?: (pin: string) => void; label: string; autoFocus?: boolean; disabled?: boolean; error?: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { if (autoFocus && !disabled) ref.current?.focus() }, [autoFocus, disabled])
  return <div className={`pin-input ${error ? 'is-error' : ''} ${disabled ? 'is-disabled' : ''}`} onClick={() => ref.current?.focus()}>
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
    {Array.from({ length: PIN_LENGTH }, (_, i) => <span key={i} aria-hidden data-filled={i < value.length || undefined} data-now={i === value.length && !disabled || undefined} />)}
  </div>
}
