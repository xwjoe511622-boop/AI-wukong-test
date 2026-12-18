'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ChevronRight, ImagePlus, MessageSquareText, X } from 'lucide-react'
import { SUPPORT_AGENTS, type SupportAgent } from '@/lib/support-agents'
import { useGame } from '@/lib/game-context'
import { uidOf } from '@/lib/wallet'
import { STATUS_LABEL, TICKET_MAX_CHARS, TICKET_MAX_IMAGES, TICKET_MAX_IMAGE_BYTES, TICKET_MIN_CHARS, TICKET_TYPES, TICKETS_MODE, compressImage, listTickets, submitTicket, validateTicket, type Ticket } from '@/lib/support-tickets'
import { useLang } from './lang-provider'
import { ProfileButton, ProfileEmpty, ProfilePageHeader } from './profile-ui'

const fmt = (ms: number) => new Date(ms).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })

function useModal() {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  return ref
}

/** 转人工：用户自己选客服（客服 1 号 DeBox、客服 2 号 QQ）；留言接口开通后，下面多一项「给客服留言」 */
export function HumanSheet({ en, onAgent, onMessage, onClose }: { en: boolean; onAgent: (agent: SupportAgent) => void; onMessage?: () => void; onClose: () => void }) {
  const ref = useModal()
  return <dialog ref={ref} aria-label={en ? 'Live support' : '人工客服'} onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }} className="cultivation-dialog support-dialog" data-no-i18n>
    <button type="button" onClick={onClose} aria-label={en ? 'Close' : '关闭'} className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    <h2 className="mb-1 text-center font-display text-[17px] text-[var(--gold-100)]">{en ? 'Live support' : '人工客服'}</h2>
    <p className="mb-3 text-center text-[12px] text-[var(--profile-muted)]">{en ? 'Choose an agent' : '选一位客服联系'}</p>
    <div className="flex flex-col gap-2.5">
      {SUPPORT_AGENTS.map(a => <button key={a.id} type="button" onClick={() => onAgent(a)} className="ticket-choice">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={a.avatar} alt="" width={44} height={44} className="size-11 shrink-0 rounded-xl object-cover" />
        <span className="flex-1"><b>{en ? a.name.replace(/客服 (\d+) 号/, 'Support #$1') : a.name}</b><small>{a.app === 'qq' ? `QQ ${a.account ?? ''}` : 'DeBox'}</small></span>
        <ChevronRight className="size-4 opacity-60" aria-hidden />
      </button>)}
      {onMessage && <button type="button" onClick={onMessage} className="ticket-choice">
        <MessageSquareText className="size-5 shrink-0 text-[var(--gold-200)]" aria-hidden />
        <span className="flex-1"><b>{en ? 'Leave a message' : '给客服留言'}</b><small>{en ? 'Describe it and attach screenshots; support replies in My messages.' : '写清问题、附截图，客服处理后在「我的留言」回复你'}</small></span>
        <ChevronRight className="size-4 opacity-60" aria-hidden />
      </button>}
    </div>
    {/* 看以前的留言和客服回复 */}
    {onMessage && <Link href="/me/tickets" className="mt-3 flex min-h-10 items-center justify-center gap-1 text-[13px] text-[var(--gold-200)]">{en ? 'View my messages' : '查看我的留言'}<ChevronRight className="size-3.5" aria-hidden /></Link>}
  </dialog>
}

/** 留言表单：类型、描述、最多 3 张截图；UID、钱包地址、时间自动带上 */
export function TicketForm({ en, initialType = 6, onClose }: { en: boolean; initialType?: number; onClose: () => void }) {
  const ref = useModal()
  const { playerId } = useGame()
  const address = playerId ?? ''
  const [type, setType] = useState(initialType)
  const [text, setText] = useState('')
  const [shots, setShots] = useState<{ file: File; url: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<Ticket | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const urls = useRef<string[]>([])
  useEffect(() => () => { urls.current.forEach(URL.revokeObjectURL) }, [])
  const t = (p: [string, string]) => en ? p[1] : p[0]

  function add(files: FileList | null) {
    const picked = [...(files ?? [])].filter(f => f.type.startsWith('image/'))
    const tooBig = picked.some(f => f.size > TICKET_MAX_IMAGE_BYTES)
    const next = picked.filter(f => f.size <= TICKET_MAX_IMAGE_BYTES).slice(0, TICKET_MAX_IMAGES - shots.length).map(file => { const url = URL.createObjectURL(file); urls.current.push(url); return { file, url } })
    setShots(list => [...list, ...next])
    setError(tooBig ? (en ? 'Each screenshot must be under 10 MB.' : '每张截图不能超过 10 MB。') : '')
    if (input.current) input.current.value = ''
  }
  async function submit() {
    const bad = validateTicket(text, shots.length)
    if (bad) { setError(en ? `Please describe the problem in at least ${TICKET_MIN_CHARS} characters.` : bad + '。'); return }
    if (busy || !address) return
    setBusy(true); setError('')
    try {
      const images = await Promise.all(shots.map(s => compressImage(s.file).catch(() => s.file)))
      setDone(await submitTicket({ type, content: text, images, uid: uidOf(address), address, lang: en ? 'en' : 'zh' }))
    } catch {
      setError(en ? 'Could not submit. Your message is still here, please try again.' : '提交失败，内容还在，请稍后再试。')
    } finally { setBusy(false) }
  }

  return <dialog ref={ref} aria-label={en ? 'Leave a message' : '给客服留言'} onCancel={onClose} className="cultivation-dialog support-dialog ticket-dialog" data-no-i18n>
    <button type="button" onClick={onClose} aria-label={en ? 'Close' : '关闭'} className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    {done ? <div className="py-4 text-center">
      <p className="font-display text-[18px] text-[var(--gold-100)]">{en ? 'Message sent' : '留言已提交'}</p>
      <p className="mt-2 text-[13px] leading-6 text-[var(--profile-muted)]">{en ? <>Reference <b className="num text-[var(--gold-200)]">{done.id}</b>. Support will handle it and reply in My messages.</> : <>编号 <b className="num text-[var(--gold-200)]">{done.id}</b>。客服会在后台处理，回复会显示在「我的留言」。</>}</p>
      <div className="mt-4 flex flex-col gap-2">
        <Link href="/me/tickets" className="btn-gold profile-button inline-flex w-full items-center justify-center">{en ? 'View my messages' : '查看我的留言'}</Link>
        <button type="button" onClick={onClose} className="min-h-10 text-[13px] text-[var(--gold-200)]">{en ? 'Back to chat' : '回到对话'}</button>
      </div>
    </div> : <form onSubmit={e => { e.preventDefault(); void submit() }} className="flex flex-col gap-3">
      <h2 className="text-center font-display text-[17px] text-[var(--gold-100)]">{en ? 'Leave a message' : '给客服留言'}</h2>
      <div><span className="asset-label !mt-0">{en ? 'Type' : '问题类型'}</span>
        <div role="group" aria-label={en ? 'Type' : '问题类型'} className="support-types">{TICKET_TYPES.map((p, i) => <button type="button" key={p[0]} aria-pressed={type === i} onClick={() => setType(i)}>{t(p)}</button>)}</div></div>
      <div><label htmlFor="ticket-text" className="asset-label !mt-0">{en ? 'What happened' : '问题描述'}</label>
        <textarea id="ticket-text" value={text} onChange={e => { setText(e.target.value); setError('') }} rows={4} maxLength={TICKET_MAX_CHARS} placeholder={en ? 'What were you doing and what went wrong? Add the time and amount or transaction hash if you can.' : '当时在做什么、出了什么问题？能写上时间、金额或交易哈希更好。'} className="support-text" />
        <p className="mt-1 text-right text-[11px] text-[var(--profile-muted)] num">{text.trim().length}/{TICKET_MAX_CHARS}</p></div>
      <div><span className="asset-label !mt-0">{en ? `Screenshots (up to ${TICKET_MAX_IMAGES})` : `截图（最多 ${TICKET_MAX_IMAGES} 张）`}</span>
        <div className="support-shots">
          {shots.map((s, i) => <figure key={s.url}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.url} alt={en ? `Screenshot ${i + 1}` : `截图 ${i + 1}`} /><button type="button" aria-label={en ? 'Remove' : '移除'} onClick={() => setShots(list => list.filter(x => x !== s))}><X className="size-3.5" aria-hidden /></button></figure>)}
          {shots.length < TICKET_MAX_IMAGES && <button type="button" className="support-add" onClick={() => input.current?.click()}><ImagePlus className="size-5" aria-hidden />{en ? 'Add' : '添加'}</button>}
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={e => add(e.target.files)} />
        </div></div>
      <p className="ticket-auto">{en ? 'Sent automatically' : '自动附带'}：UID <b className="num">{address ? uidOf(address) : '-'}</b> · {en ? 'wallet' : '钱包'} <b className="num">{address ? `${address.slice(0, 6)}…${address.slice(-4)}` : '-'}</b> · {en ? 'time' : '提交时间'}</p>
      {error && <p role="alert" className="text-[13px] leading-6 text-[#f0a58a]">{error}</p>}
      <ProfileButton type="submit" size="large" disabled={busy || !address}>{busy ? (en ? 'Submitting…' : '提交中…') : (en ? 'Submit' : '提交留言')}</ProfileButton>
      <p className="text-center text-[11.5px] leading-5 text-[var(--profile-muted)]">{en ? 'Never put your seed phrase, private key or PIN in a message.' : '请勿在留言里填写助记词、私钥或支付密码。'}</p>
    </form>}
  </dialog>
}

/** 我的留言：处理状态 + 客服回复 */
export function MyTickets() {
  const { lang } = useLang()
  const en = lang === 'en'
  const t = (p: [string, string]) => en ? p[1] : p[0]
  const { playerId } = useGame()
  const [list, setList] = useState<Ticket[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [big, setBig] = useState<string | null>(null)
  useEffect(() => {
    if (!playerId) return
    listTickets(playerId).then(setList).catch(() => setFailed(true))
  }, [playerId])

  return <div className="support-dialog flex flex-col gap-4" data-no-i18n>
    <ProfilePageHeader title={en ? 'My messages' : '我的留言'} back="/me/support" backLabel={en ? 'Support' : '客服中心'} />
    {TICKETS_MODE === 'demo' && <p className="text-center text-[11.5px] text-[var(--profile-muted)]">{en ? 'Preview: messages are saved on this device only; a demo reply appears after 1 minute.' : '预览演示：留言只存在本机，提交 1 分钟后出现演示回复。'}</p>}
    {failed ? <ProfileEmpty title={en ? 'Could not load' : '加载失败'}>{en ? 'Please try again later.' : '请稍后再试。'}</ProfileEmpty>
      : !list ? <p className="py-10 text-center text-[13px] text-[var(--profile-muted)]">{en ? 'Loading…' : '加载中…'}</p>
      : !list.length ? <ProfileEmpty title={en ? 'No messages yet' : '还没有留言'}>{en ? 'Tap Live support in the Support center to leave one.' : '在客服中心点「转人工」→「给客服留言」。'}</ProfileEmpty>
      : <ul className="flex flex-col gap-3">{list.map(k => <li key={k.id} className="profile-surface ticket-item">
        <p className="flex items-center justify-between gap-2 text-[12px] text-[var(--profile-muted)]"><span>{t(TICKET_TYPES[k.type] ?? TICKET_TYPES[6])} · <span className="num">{k.id}</span></span><span className={`ticket-status is-${k.status}`}>{t(STATUS_LABEL[k.status])}</span></p>
        <p className="mt-2 whitespace-pre-wrap break-words text-[14px] leading-6 text-[#f2e6c8]">{k.content}</p>
        {!!k.images.length && <div className="mt-2 flex gap-2">{k.images.map((src, i) => <button key={i} type="button" onClick={() => setBig(src)} className="ticket-thumb">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={en ? `Screenshot ${i + 1}` : `截图 ${i + 1}`} /></button>)}</div>}
        <p className="mt-2 text-[11.5px] text-[var(--profile-muted)] num">{fmt(k.createdAt)}</p>
        {k.reply && <div className="ticket-reply"><p className="text-[12px] text-[var(--gold-200)]">{en ? 'Support reply' : '客服回复'}{k.repliedAt ? <span className="num"> · {fmt(k.repliedAt)}</span> : null}</p><p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-6">{k.reply}</p></div>}
      </li>)}</ul>}
    {big && <ImageViewer src={big} onClose={() => setBig(null)} />}
  </div>
}

function ImageViewer({ src, onClose }: { src: string; onClose: () => void }) {
  const ref = useModal()
  return <dialog ref={ref} onCancel={onClose} onClick={onClose} className="ticket-viewer">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt="" />
  </dialog>
}
