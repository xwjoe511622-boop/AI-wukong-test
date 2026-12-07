'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { KeyRound, Loader2, LockKeyhole, ShieldCheck } from 'lucide-react'
import { changePin, hasPin, lockedUntil, MAX_FAILS, LOCK_MINUTES, pinProblem, resetPin, setPin, verifyMessage, verifyPin } from '@/lib/pay-pin'
import { loadSession, signPinReset, WalletError } from '@/lib/wallet-client'
import { useProduct } from './product-provider'
import { PinInput } from './pin-input'
import { ProfileButton } from './profile-ui'

export const PIN_NOTE = '支付密码不是钱包密码。平台任何时候都不会索要你的钱包密码或助记词。'

type SetupMode = 'set' | 'change' | 'reset'
type Step = 'old' | 'new' | 'again'
const TITLE: Record<SetupMode, string> = { set: '设置支付密码', change: '修改支付密码', reset: '重设支付密码' }
const ASK: Record<Step, string> = { old: '请输入当前的支付密码', new: '请设置 6 位数字支付密码', again: '请再输入一遍，确认密码' }

/** 设置 / 修改 / 重设支付密码的输入流程（忘记重设时，调用前已经完成钱包签名） */
export function PinSetupForm({ mode, player, onDone, onCancel }: { mode: SetupMode; player: string; onDone: (text: string) => void; onCancel?: () => void }) {
  const [step, setStep] = useState<Step>(mode === 'change' ? 'old' : 'new')
  const [value, setValue] = useState('')
  const [old, setOld] = useState('')
  const [first, setFirst] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function next(pin: string) {
    setError('')
    if (step === 'old') { setOld(pin); setStep('new'); setValue(''); return }
    if (step === 'new') {
      const problem = pinProblem(pin)
      if (problem) { setError(problem); setValue(''); return }
      setFirst(pin); setStep('again'); setValue(''); return
    }
    setBusy(true)
    const fail = mode === 'set' ? await setPin(player, first, pin) : mode === 'change' ? await changePin(player, old, first, pin) : await resetPin(player, first, pin)
    setBusy(false)
    if (fail) {
      setError(fail); setValue(''); setFirst('')
      // 旧密码错了回到第一步；新密码的问题回到「设置新密码」
      setStep(mode === 'change' && !/新密码|两次|太简单|6 位/.test(fail) ? 'old' : 'new')
      if (mode === 'change' && /锁定/.test(fail)) onCancel?.()
      return
    }
    onDone(mode === 'set' ? '支付密码已设置。' : mode === 'change' ? '支付密码已修改。' : '支付密码已重设。')
  }
  return <div className="pin-setup">
    <p className="text-sm text-[var(--gold-100)]">{ASK[step]}</p>
    <div className="mt-3"><PinInput key={step} label={ASK[step]} value={value} onChange={v => { setValue(v); setError('') }} onComplete={next} disabled={busy} error={!!error} /></div>
    {error && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">{error}</p>}
    {step !== 'old' && <p className="mt-3 text-[12px] leading-5 text-[var(--profile-muted)]">不能用连续或重复的数字（如 123456、111111）。</p>}
    {onCancel && <div className="mt-4"><ProfileButton secondary size="small" onClick={onCancel}>取消</ProfileButton></div>}
  </div>
}

/** 「设置」页里的支付密码区块：状态、设置、修改、忘记重设（钱包签名） */
export function PayPinSetting() {
  const { state } = useProduct()
  const player = state?.playerId ?? ''
  const [mode, setMode] = useState<SetupMode | null>(null)
  const [signing, setSigning] = useState(false)
  const [notice, setNotice] = useState('')
  const [, rerender] = useState(0)
  const set = !!player && hasPin(player)
  const locked = player ? lockedUntil(player) : 0
  useEffect(() => { if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('pin') === 'reset' && player && hasPin(player)) setNotice('忘记了支付密码？点「忘记支付密码」，用钱包签名确认是本人后即可重设。') }, [player])
  async function forgot() {
    setNotice(''); setSigning(true)
    const session = loadSession()
    try {
      if (!session || session.demo) await new Promise(r => setTimeout(r, 1200))
      else await signPinReset(session.address)
      setMode('reset')
    } catch (e) { setNotice(e instanceof WalletError ? e.message : '钱包签名失败，请重试。') }
    setSigning(false)
  }
  const done = (text: string) => { setMode(null); setNotice(text); rerender(n => n + 1) }
  return <section className="profile-surface profile-article" id="pay-pin">
    <h2 className="flex items-center gap-2"><KeyRound className="size-4 text-[var(--gold-300)]" aria-hidden />支付密码</h2>
    <p className="flex items-center justify-between gap-2"><span>状态</span><strong className={set ? 'text-[#9fd8a8]' : 'text-[#f0b49a]'}>{set ? (locked ? '已锁定' : '已设置') : '未设置'}</strong></p>
    <p className="text-[12px] leading-5 text-[var(--profile-muted)]">6 位数字，只在<strong className="text-[var(--gold-200)]">提现</strong>和<strong className="text-[var(--gold-200)]">召唤成功后的付款</strong>时输入。连续输错 {MAX_FAILS} 次锁定 {LOCK_MINUTES} 分钟。{PIN_NOTE}</p>
    {mode ? <div className="mt-3 border-t border-[var(--gold-600)]/25 pt-3"><p className="mb-2 font-display text-sm text-[var(--gold-100)]">{TITLE[mode]}</p><PinSetupForm mode={mode} player={player} onDone={done} onCancel={() => setMode(null)} /></div>
      : <div className="mt-2 flex flex-wrap gap-2">
        {!set ? <ProfileButton size="small" disabled={!player} onClick={() => { setNotice(''); setMode('set') }}>设置支付密码</ProfileButton>
          : <><ProfileButton size="small" onClick={() => { setNotice(''); setMode('change') }}>修改支付密码</ProfileButton><ProfileButton size="small" secondary disabled={signing} onClick={forgot}>{signing ? '等待钱包签名…' : '忘记支付密码'}</ProfileButton></>}
      </div>}
    {signing && <p role="status" className="mt-2 flex items-center gap-2 text-[12px] text-[var(--gold-200)]"><Loader2 className="size-4 animate-spin" aria-hidden />{loadSession()?.demo ? '等待钱包签名…（演示）' : '请在钱包里确认签名，确认是本人后即可重设'}</p>}
    {notice && <p role="status" className="mt-2 text-[12px] leading-5 text-[var(--gold-200)]">{notice}</p>}
  </section>
}

/**
 * 输入支付密码确认一笔操作（提现、付款）。
 * 还没设置支付密码的：先在弹框里设置，设好即视为确认。
 * render 里放金额、对象等核对信息；确认通过后调用 onConfirm。
 */
export function PinConfirm({ player, title, children, onConfirm, onClose, busyText }: { player: string; title: string; children?: ReactNode; onConfirm: () => void; onClose: () => void; busyText?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  return <dialog ref={ref} aria-label={title} onCancel={onClose} className="cultivation-dialog pay-sign">
    <PinConfirmBody player={player} title={title} onConfirm={onConfirm} onCancel={onClose} busyText={busyText}>{children}</PinConfirmBody>
  </dialog>
}

/** 弹框里的内容：核对信息 + 支付密码（也给「付款」弹框复用） */
export function PinConfirmBody({ player, title, children, onConfirm, onCancel, busyText = '验证中…' }: { player: string; title: string; children?: ReactNode; onConfirm: () => void; onCancel: () => void; busyText?: string }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [setup, setSetup] = useState(() => !hasPin(player))
  const [lock, setLock] = useState(() => lockedUntil(player))
  async function check(pin: string) {
    setBusy(true); setError('')
    const result = await verifyPin(player, pin)
    setBusy(false)
    if (result.ok) { onConfirm(); return }
    setValue(''); setError(verifyMessage(result))
    if (result.reason === 'locked') setLock(result.until)
  }
  return <>
    <h2 className="flex items-center gap-2 font-display text-xl text-gold"><ShieldCheck className="size-5" aria-hidden />{title}</h2>
    {children && <div className="mt-4">{children}</div>}
    {setup ? <div className="mt-4">
      <p className="mb-2 text-[12px] leading-5 text-[var(--profile-muted)]">你还没有设置支付密码。先设置一个 6 位数字支付密码，设置完成即确认本次操作。{PIN_NOTE}</p>
      <PinSetupForm mode="set" player={player} onDone={() => { setSetup(false); onConfirm() }} />
      <div className="mt-4"><ProfileButton secondary onClick={onCancel}>取消</ProfileButton></div>
    </div> : lock ? <div className="mt-4">
      <p role="alert" className="flex items-start gap-2 text-sm leading-6 text-[#f0b49a]"><LockKeyhole className="mt-1 size-4 shrink-0" aria-hidden />{verifyMessage({ ok: false, reason: 'locked', until: lock })}</p>
      <p className="mt-2 text-[12px] text-[var(--profile-muted)]">忘记了支付密码？可以到 <Link href="/me/security?pin=reset" className="underline underline-offset-2">设置 · 支付密码</Link> 用钱包签名重设。</p>
      <div className="mt-4"><ProfileButton secondary onClick={onCancel}>关闭</ProfileButton></div>
    </div> : <div className="mt-4">
      <p className="text-sm text-[var(--gold-100)]">请输入 6 位支付密码</p>
      <div className="mt-3"><PinInput label="支付密码" value={value} onChange={v => { setValue(v); setError('') }} onComplete={check} disabled={busy} error={!!error} /></div>
      {busy && <p role="status" className="mt-2 flex items-center justify-center gap-2 text-[12px] text-[var(--gold-200)]"><Loader2 className="size-4 animate-spin" aria-hidden />{busyText}</p>}
      {error && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">{error}</p>}
      <p className="mt-3 flex items-center justify-between gap-2 text-[12px] text-[var(--profile-muted)]"><span>{PIN_NOTE.split('。')[0]}。</span><Link href="/me/security?pin=reset" className="shrink-0 underline underline-offset-2">忘记支付密码？</Link></p>
      <div className="mt-4"><ProfileButton secondary onClick={onCancel} disabled={busy}>取消</ProfileButton></div>
    </div>}
  </>
}
