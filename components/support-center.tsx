'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChevronDown, ExternalLink, Headset, ImagePlus, MessageSquareText, X, ChevronRight } from 'lucide-react'
import { FAQ, ISSUE_TYPES, SUPPORT_API, SUPPORT_HOURS } from '@/lib/faq'
import { SUPPORT_AGENTS, pickAgent, type SupportAgent } from '@/lib/support-agents'
import { useLang } from './lang-provider'
import { ProfileButton } from './profile-ui'

const MAX_SHOTS = 3, MAX_BYTES = 5 * 1024 * 1024

/**
 * 客服中心：人工客服（最上面）→ 提交问题（默认收起；提交接口没开通时只写「即将开放」）→ 常见疑问。
 *  · 提交问题：选类型、写描述、附截图，钱包地址自动带上——不紧急的事留言，客服不用实时在线；
 *  · 人工客服：在 DeBox 上联系，可直接跳转或扫码。
 * 两个通道都靠部署时配置（接口地址、客服链接）。没配的时候如实告诉用户「尚未开通」，绝不假装提交成功。
 */
export function SupportCenter({ address }: { address?: string | null }) {
  const { lang } = useLang()
  const en = lang === 'en'
  const t = (pair: [string, string]) => pair[en ? 1 : 0]
  const [type, setType] = useState(0)
  const [text, setText] = useState('')
  const [shots, setShots] = useState<{ file: File; url: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const [qr, setQr] = useState<SupportAgent | null>(null)
  // 一键联系分到的客服：进页面后随机挑一位（先用 1 号占位，避免服务端和浏览器渲染不一致）
  const [quick, setQuick] = useState<SupportAgent>(SUPPORT_AGENTS[0])
  useEffect(() => { setQuick(pickAgent()) }, [])
  // 提交问题默认收起，点标题展开
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const urls = useRef<string[]>([])
  useEffect(() => () => { urls.current.forEach(URL.revokeObjectURL) }, [])

  function addShots(files: FileList | null) {
    const picked = [...(files ?? [])].filter(f => f.type.startsWith('image/'))
    const tooBig = picked.some(f => f.size > MAX_BYTES)
    const next = picked.filter(f => f.size <= MAX_BYTES).slice(0, MAX_SHOTS - shots.length).map(file => { const url = URL.createObjectURL(file); urls.current.push(url); return { file, url } })
    setShots(list => [...list, ...next])
    setResult(tooBig ? { ok: false, text: en ? 'Each screenshot must be under 5 MB.' : '每张截图不能超过 5 MB。' } : null)
    if (input.current) input.current.value = ''
  }
  const summary = () => [`${en ? 'Type' : '问题类型'}: ${t(ISSUE_TYPES[type])}`, `${en ? 'Wallet' : '钱包地址'}: ${address ?? '-'}`, `${en ? 'Time' : '时间'}: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })} (UTC+8)`, '', text.trim()].join('\n')
  async function copy() {
    try { await navigator.clipboard.writeText(summary()); setResult({ ok: true, text: en ? 'Copied. Paste it to support together with your screenshots.' : '已复制。联系客服时把它和截图一起发过去。' }) }
    catch { setResult({ ok: false, text: en ? 'Copy was blocked. Please select and copy the text yourself.' : '复制受限，请手动选中文字复制。' }) }
  }
  async function submit() {
    if (busy || text.trim().length < 5) return
    // 提交通道没开通：如实说，不假装成功。内容还在，可以复制下来找人工客服
    if (!SUPPORT_API) { setResult({ ok: false, text: en ? 'Online submission is not open yet, so this was NOT sent. You can copy your question and send it through live support.' : '在线提交通道尚未开通，这条问题还没有发出去。你可以先复制问题内容，通过人工服务发给客服。' }); return }
    setBusy(true); setResult(null)
    try {
      const body = new FormData()
      body.set('type', ISSUE_TYPES[type][0]); body.set('description', text.trim()); body.set('address', address ?? ''); body.set('lang', lang)
      shots.forEach(s => body.append('screenshots', s.file, s.file.name))
      const response = await fetch(SUPPORT_API, { method: 'POST', body })
      if (!response.ok) throw new Error(String(response.status))
      const data = await response.json().catch(() => null) as { id?: string } | null
      setResult({ ok: true, text: en ? `Submitted${data?.id ? `. Reference: ${data.id}` : ''}. Support will reply as soon as possible.` : `已提交${data?.id ? `，编号 ${data.id}` : ''}。客服会尽快处理。` })
      setText(''); setShots([])
    } catch {
      setResult({ ok: false, text: en ? 'Could not submit. Your question is still here: please try again, or copy it and use live support.' : '提交失败，问题内容还在。请稍后再试，或复制内容找人工客服。' })
    } finally { setBusy(false) }
  }

  return <div className="flex flex-col gap-4" data-no-i18n>
    {/* AI 悟空小助手：放在最上面，先问它，答不了再找人工 */}
    <Link href="/me/assistant" className="assistant-entry">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/avatars/default-monkey.jpg" alt="" width={48} height={48} className="assistant-avatar" />
      <span className="min-w-0 flex-1"><span className="block font-display text-[16px] text-[var(--gold-100)]">{en ? 'AI Wukong Assistant' : 'AI 悟空小助手'}</span><span className="mt-0.5 block text-[12px] leading-5 text-[var(--profile-muted)]">{en ? 'Ask me anything about AI Wukong · instant answers 24/7' : '召唤、打款、修炼、充值……有问题先问我，24 小时秒回'}</span></span>
      <span className="assistant-entry-go">{en ? 'Ask' : '去提问'}<ChevronRight className="size-3.5" aria-hidden /></span>
    </Link>


    <section className="profile-surface" aria-labelledby="support-live">
      <h2 id="support-live" className="support-title"><Headset className="size-4" aria-hidden />{en ? 'Live support' : '人工客服'}</h2>
      <p className="support-note">{en ? 'Our support staff are on DeBox. Tap Contact support to be connected at random, or pick an agent below to open DeBox or scan their QR code.' : '客服都在 DeBox 上。点「联系客服」随机分配一位；也可以在下面点选某位客服，用 DeBox 联系或扫码加好友。'}{SUPPORT_HOURS ? (en ? ` Hours: ${SUPPORT_HOURS}.` : `服务时间：${SUPPORT_HOURS}。`) : ''}</p>
      {/* 一键联系：进页面时随机分配一位客服，点了直接跳 DeBox */}
      <a href={quick.url} target="_blank" rel="noopener noreferrer" className="btn-gold profile-button support-quick">{en ? 'Contact support' : '联系客服'}<ExternalLink className="size-4" aria-hidden /></a>
      <p className="mt-1.5 text-center text-[12px] text-[var(--profile-muted)]">{en ? 'We will connect you to an available agent at random.' : '随机为你分配一位客服'}</p>
      <p className="support-sub">{en ? 'Or choose an agent' : '或者选一位客服'}</p>
      <ul className="support-grid">{SUPPORT_AGENTS.map(a => <li key={a.id}>
        <button type="button" onClick={() => setQr(a)} className="support-tile" aria-label={en ? a.name.replace(/客服 (\d+) 号/, 'Support #$1') : a.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={a.avatar} alt="" width={52} height={52} className="support-tile-avatar" />
          <span className="support-tile-name">{en ? a.name.replace(/客服 (\d+) 号/, 'Support #$1') : a.name}</span>
        </button>
      </li>)}</ul>
      {qr && <AgentQr agent={qr} en={en} onClose={() => setQr(null)} />}
      <p className="mt-3 text-[12px] leading-5 text-[var(--profile-muted)]">{en ? 'Only contact the support staff listed here. Support never messages you first, never asks for your private key or seed phrase, and never asks you to send funds to a person.' : '请只联系这里列出的客服。客服不会主动私信你，不会索要私钥或助记词，也不会让你向个人转账。'}</p>
    </section>

    <section className="profile-surface" aria-labelledby="support-submit">
      <button type="button" id="support-submit" aria-expanded={open} aria-controls="support-submit-body" onClick={() => setOpen(v => !v)} className="support-title support-fold">
        <MessageSquareText className="size-4" aria-hidden /><span className="flex-1 text-left">{en ? 'Submit a question (message us)' : '提交问题（在线留言）'}</span><ChevronDown className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && <div id="support-submit-body">
        {SUPPORT_API ? <>
      <p className="support-note">{en ? 'For anything that is not urgent. Describe what happened and attach screenshots; your wallet address is included automatically.' : '不紧急的问题在这里留言。写清楚发生了什么、附上截图，钱包地址会自动带上。'}</p>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void submit() }} className="mt-3 flex flex-col gap-3">
        <div><span className="asset-label !mt-0">{en ? 'Type' : '问题类型'}</span>
          <div role="group" aria-label={en ? 'Type' : '问题类型'} className="support-types">{ISSUE_TYPES.map((pair, i) => <button type="button" key={pair[0]} aria-pressed={type === i} onClick={() => setType(i)}>{t(pair)}</button>)}</div></div>
        <div><label htmlFor="support-text" className="asset-label !mt-0">{en ? 'What happened' : '问题描述'}</label>
          <textarea id="support-text" value={text} onChange={e => { setText(e.target.value); setResult(null) }} rows={4} maxLength={1000} required placeholder={en ? 'What were you doing, what did you expect, and what happened instead? Include the time if you can.' : '当时在做什么、本来应该怎样、实际发生了什么？知道的话写上发生时间。'} className="support-text" /></div>
        <div><span className="asset-label !mt-0">{en ? `Screenshots (up to ${MAX_SHOTS})` : `截图（最多 ${MAX_SHOTS} 张）`}</span>
          <div className="support-shots">
            {shots.map((s, i) => <figure key={s.url}><img src={s.url} alt={en ? `Screenshot ${i + 1}` : `截图 ${i + 1}`} /><button type="button" aria-label={en ? 'Remove' : '移除'} onClick={() => setShots(list => list.filter(x => x !== s))}><X className="size-3.5" aria-hidden /></button></figure>)}
            {shots.length < MAX_SHOTS && <button type="button" className="support-add" onClick={() => input.current?.click()}><ImagePlus className="size-5" aria-hidden />{en ? 'Add' : '添加'}</button>}
            <input ref={input} type="file" accept="image/*" multiple hidden onChange={e => addShots(e.target.files)} />
          </div></div>
        <p className="text-[12px] leading-5 text-[var(--profile-muted)]">{en ? 'Wallet address' : '钱包地址'}：<code className="break-all text-[var(--gold-200)]">{address ?? (en ? 'not connected' : '未连接钱包')}</code></p>
        {result && <p role={result.ok ? 'status' : 'alert'} className={`text-[13px] leading-6 ${result.ok ? 'text-[#9fe6d6]' : 'text-[#f0a58a]'}`}>{result.text}</p>}
        <div className="flex flex-col gap-2">
          <ProfileButton size="large" disabled={busy || text.trim().length < 5} onClick={() => void submit()}>{busy ? (en ? 'Submitting…' : '提交中…') : (en ? 'Submit' : '提交')}</ProfileButton>
          <button type="button" onClick={copy} disabled={text.trim().length < 5} className="min-h-10 text-[13px] text-[var(--gold-200)] underline underline-offset-4 disabled:opacity-40">{en ? 'Copy my question' : '复制问题内容'}</button>
        </div>
      </form>
        </> : <p className="support-note">{en ? 'Online messages are opening soon. For now, please contact live support above.' : '在线留言即将开放，请先联系上面的人工客服。'}</p>}
      </div>}
    </section>

    <section className="profile-surface profile-article" aria-labelledby="support-faq">
      <h2 id="support-faq">{en ? 'Common questions' : '常见疑问'}</h2>
      {FAQ.map(group => <div key={group.id} className="support-group">
        <h3>{t(group.title)}</h3>
        {group.items.map(item => <details key={item.q[0]}><summary>{t(item.q)}</summary><div>{t(item.a)}</div></details>)}
      </div>)}
    </section>
  </div>
}

/** 客服的 DeBox 名片码：放大显示，方便另一台手机用 DeBox 扫，或截图保存 */
function AgentQr({ agent, en, onClose }: { agent: SupportAgent; en: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  return <dialog ref={ref} aria-label={en ? `${agent.name} QR code` : `${agent.name} 的二维码`} onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }} className="cultivation-dialog support-qr-dialog">
    <button type="button" onClick={onClose} aria-label={en ? 'Close' : '关闭'} className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    {/* 弹窗顶部：头像 + 编号 */}
    <div className="mb-3 flex items-center justify-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={agent.avatar} alt="" width={48} height={48} className="size-12 rounded-xl object-cover" />
      <p className="font-display text-[17px] text-[var(--gold-100)]">{en ? agent.name.replace(/客服 (\d+) 号/, 'Support #$1') : agent.name}</p>
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={agent.qr} alt={en ? `${agent.name} DeBox QR code` : `${agent.name} 的 DeBox 二维码`} className="support-qr-img" />
    <p className="mt-3 text-center text-[12px] leading-5 text-[var(--profile-muted)]">{en ? 'Scan with DeBox, or long-press to save.' : '用 DeBox 扫一扫加好友，也可以长按保存图片。'}</p>
    <a href={agent.url} target="_blank" rel="noopener noreferrer" className="btn-gold profile-button mt-3 inline-flex w-full items-center justify-center">{en ? 'Open DeBox' : '去 DeBox 联系'}</a>
  </dialog>
}
