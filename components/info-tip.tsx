'use client'

import { Info } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

/**
 * 小 ⓘ 按钮：点一下在旁边弹出说明气泡，点气泡外面或按 Esc 关闭。
 * 只有图标能点，不把整行变成可点击的。
 */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLSpanElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [open])
  return <span ref={box} className="info-tip">
    <button type="button" className="info-tip-btn" aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}><Info className="size-3.5" aria-hidden /></button>
    {open && <span id={id} role="note" className="info-tip-bubble">{children}</span>}
  </span>
}
