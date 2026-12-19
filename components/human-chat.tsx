'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUp, Headset, ImagePlus, X } from 'lucide-react'
import { useGame } from '@/lib/game-context'
import { uidOf } from '@/lib/wallet'
import { CHAT_MAX_CHARS, CHAT_MAX_IMAGE_BYTES, CHAT_POLL_MS, compressImage, fetchChat, mergeChat, sendChat, validateChatText, type ChatMessage } from '@/lib/support-chat'

const hhmm = (t: number) => new Date(t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })

/**
 * 人工客服聊天：在客服中心里打开，像聊天软件一样发文字、发截图，客服在后台回复。
 * 每 4 秒拉一次新消息；UID 和钱包地址自动带上，不用用户自己填。
 */
export function HumanChat({ en, onBack }: { en: boolean; onBack: () => void }) {
  const { playerId } = useGame()
  const address = playerId ?? ''
  const [list, setList] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const last = list.length ? list[list.length - 1].createdAt : 0

  const pull = useCallback(async (after: number) => {
    if (!address) return
    try { const incoming = await fetchChat(address, after); setList(l => mergeChat(l, incoming)) } catch { /* 网络抖动，下一轮再拉 */ }
  }, [address])
  useEffect(() => { void pull(0) }, [pull])
  useEffect(() => { const t = setInterval(() => void pull(last), CHAT_POLL_MS); return () => clearInterval(t) }, [pull, last])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [list.length])

  async function send(m: { text?: string; image?: Blob }) {
    if (busy || !address) return
    setBusy(true); setError('')
    try {
      const mine = await sendChat({ ...m, address, uid: uidOf(address), lang: en ? 'en' : 'zh' })
      setList(l => mergeChat(l, [mine]))
      if (m.text) setText('')
      setTimeout(() => void pull(mine.createdAt), 2200)
    } catch { setError(en ? 'Failed to send. Please try again.' : '发送失败，请稍后再试。') }
    finally { setBusy(false) }
  }
  function submitText() {
    const bad = validateChatText(text)
    if (bad) { setError(bad); return }
    void send({ text })
  }
  async function pickImage(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) { setError(en ? 'Please choose an image.' : '请选择图片。'); return }
    if (file.size > CHAT_MAX_IMAGE_BYTES) { setError(en ? 'Image is too large (max 10 MB).' : '图片太大了，最大 10 MB。'); return }
    try { await send({ image: await compressImage(file) }) } catch { setError(en ? 'Could not read this image.' : '这张图片读取失败，换一张试试。') }
  }

  return <div className="assistant-page human-chat">
    <div className="assistant-top">
      <button type="button" onClick={onBack} className="human-back" aria-label={en ? 'Back to assistant' : '返回小助手'}><ArrowLeft className="size-4" aria-hidden /></button>
      <span className="human-avatar" aria-hidden><Headset className="size-5" /></span>
      <div className="min-w-0 flex-1"><p className="font-display text-[15px] text-[var(--gold-100)]">{en ? 'Live support' : '人工客服'}</p><p className="text-[11.5px] text-[var(--profile-muted)]">{en ? 'Send text or screenshots; we reply here' : '可发文字和截图，客服会在这里回复你'}</p></div>
    </div>

    <div className="assistant-log" role="log" aria-live="polite">
      <p className="human-system">{en ? 'Your UID and wallet address are sent automatically. Support will never ask for your seed phrase, private key or payment PIN.' : '已自动带上你的 UID 和钱包地址。客服不会索要助记词、私钥或支付密码。'}</p>
      {!list.length && <div className="assistant-row"><span className="human-avatar is-small" aria-hidden><Headset className="size-4" /></span><p className="assistant-bubble">{en ? 'Hi, how can we help? Describe the issue, and a screenshot helps us check faster.' : '你好，请问遇到了什么问题？描述一下情况，附上截图能更快帮你查。'}</p></div>}
      {list.map(m => m.from === 'user'
        ? <div key={m.id} className="assistant-row is-me"><div className="human-msg is-me">
          {m.image ? <button type="button" className="human-image" onClick={() => setPreview(m.image!)}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={m.image} alt={en ? 'Screenshot' : '截图'} /></button> : <p className="assistant-bubble is-me" data-no-i18n>{m.text}</p>}
          <span className="human-time">{hhmm(m.createdAt)}</span></div></div>
        : m.from === 'system' ? <p key={m.id} className="human-system" data-no-i18n>{m.text}</p>
        : <div key={m.id} className="assistant-row"><span className="human-avatar is-small" aria-hidden><Headset className="size-4" /></span><div className="human-msg">
          {m.agentName && <span className="human-name" data-no-i18n>{m.agentName}</span>}
          {m.image ? <button type="button" className="human-image" onClick={() => setPreview(m.image!)}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={m.image} alt="" /></button> : <p className="assistant-bubble" data-no-i18n>{m.text}</p>}
          <span className="human-time">{hhmm(m.createdAt)}</span></div></div>)}
      <div ref={end} className="assistant-end" />
    </div>

    {error && <p role="alert" className="human-error">{error}</p>}
    <form className="assistant-input human-input" onSubmit={e => { e.preventDefault(); submitText() }}>
      <button type="button" className="human-attach" onClick={() => fileRef.current?.click()} disabled={busy || !address} aria-label={en ? 'Send a screenshot' : '发送截图'}><ImagePlus className="size-5" aria-hidden /></button>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { void pickImage(e.target.files?.[0]); e.target.value = '' }} />
      <input value={text} onChange={e => setText(e.target.value.slice(0, CHAT_MAX_CHARS))} placeholder={address ? (en ? 'Type a message…' : '输入消息…') : (en ? 'Connect your wallet first' : '请先连接钱包')} aria-label={en ? 'Message' : '消息'} enterKeyHint="send" disabled={!address} />
      <button type="submit" disabled={!text.trim() || busy || !address} aria-label={en ? 'Send' : '发送'}><ArrowUp className="size-4" aria-hidden /></button>
    </form>
    {preview && <div className="human-preview" role="dialog" aria-label={en ? 'Image' : '图片'} onClick={() => setPreview(null)}>
      <button type="button" aria-label={en ? 'Close' : '关闭'}><X className="size-5" aria-hidden /></button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={preview} alt="" />
    </div>}
  </div>
}
