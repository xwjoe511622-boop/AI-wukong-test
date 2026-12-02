'use client'

import { useEffect, useRef, useState } from 'react'
import { NICKNAME_MAX, NICKNAME_MIN } from '@/lib/product-state'
import { useProduct } from './product-provider'
import { ProfileButton } from './profile-ui'

/** 修改用户名：2–12 个字，可以反复改；清空保存就恢复默认的「悟空召唤者」。重名和敏感词由后端把关 */
export function RenameDialog({ onClose }: { onClose: () => void }) {
  const { state, act } = useProduct()
  const ref = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState(state?.nickname ?? '')
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  const length = [...name.trim()].length
  const bad = length > 0 && (length < NICKNAME_MIN || length > NICKNAME_MAX)
  const save = () => { if (!bad && act({ type: 'set-name', name })) onClose() }
  return <dialog ref={ref} aria-labelledby="rename-title" onCancel={onClose} className="cultivation-dialog">
    <h2 id="rename-title" className="font-display text-xl text-gold">修改用户名</h2>
    <label htmlFor="rename-input" className="asset-label mt-4">用户名</label>
    <div className="asset-field"><input id="rename-input" autoFocus value={name} maxLength={NICKNAME_MAX * 2} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) save() }} placeholder="悟空召唤者" autoComplete="off" spellCheck={false} /></div>
    <p className={`mt-2 text-xs leading-5 ${bad ? 'text-[#f0a58a]' : 'text-[var(--profile-muted)]'}`} role={bad ? 'alert' : undefined}>{NICKNAME_MIN}–{NICKNAME_MAX} 个字，可以随时再改。留空则用默认名称。</p>
    <div className="mt-5 flex flex-col gap-2"><ProfileButton size="large" disabled={bad} onClick={save}>保存</ProfileButton><ProfileButton size="large" secondary onClick={onClose}>取消</ProfileButton></div>
  </dialog>
}
