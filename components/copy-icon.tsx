'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

/**
 * 复制图标：只有一个小图标，不带「复制」字样。点一下复制 value（完整的 UID 或钱包地址），
 * 图标变成对勾两秒；复制不了时（个别钱包浏览器）图标变红，地址可以长按手动复制。
 * label 只给读屏用，比如「UID」「钱包地址」。
 */
export function CopyIcon({ value, label, className = '' }: { value?: string | null; label: string; className?: string }) {
  const [done, setDone] = useState<'ok' | 'fail' | null>(null)
  async function copy(event: React.MouseEvent) {
    event.preventDefault(); event.stopPropagation()
    if (!value) return
    try { await navigator.clipboard.writeText(value); setDone('ok') } catch { setDone('fail') }
    setTimeout(() => setDone(null), 2000)
  }
  return <button type="button" onClick={copy} disabled={!value} aria-label={done === 'ok' ? `已复制${label}` : `复制${label}`} title={done === 'fail' ? '没能复制，请长按手动复制' : `复制${label}`} className={`copy-icon ${done ? `is-${done}` : ''} ${className}`}>
    {done === 'ok' ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
    <span role="status" aria-live="polite" className="sr-only">{done === 'ok' ? `已复制${label}` : done === 'fail' ? '没能复制，请长按手动复制' : ''}</span>
  </button>
}
