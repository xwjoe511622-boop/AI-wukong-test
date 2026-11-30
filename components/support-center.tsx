'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Headset, ImagePlus, MessageSquareText, X } from 'lucide-react'
import { FAQ, ISSUE_TYPES, SUPPORT_API, SUPPORT_HOURS, SUPPORT_URL } from '@/lib/faq'
import { useLang } from './lang-provider'
import { ProfileButton } from './profile-ui'

const MAX_SHOTS = 3, MAX_BYTES = 5 * 1024 * 1024

/**
 * 客服中心：两种联系方式 + 常见疑问。
 *  · 提交问题：选类型、写描述、附截图，钱包地址自动带上——不紧急的事留言，客服不用实时在线；
 *  · 人工服务：直接跳到客服渠道。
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
    // 提交通道没开通：如实说，不假装成功。内容还在，可以复制下来走人工服务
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
      setResult({ ok: false, text: en ? 'Could not submit. Your question is still here: please try again, or copy it and use live support.' : '提交失败，问题内容还在。请稍后再试，或复制内容走人工服务。' })
    } finally { setBusy(false) }
  }

  return <div className="flex flex-col gap-4" data-no-i18n>
    <section className="profile-surface" aria-labelledby="support-submit">
      <h2 id="support-submit" className="support-title"><MessageSquareText className="size-4" aria-hidden />{en ? 'Submit a question' : '提交问题'}</h2>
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
    </section>

    <section className="profile-surface" aria-labelledby="support-live">
      <h2 id="support-live" className="support-title"><Headset className="size-4" aria-hidden />{en ? 'Live support' : '人工服务'}</h2>
      <p className="support-note">{SUPPORT_URL ? (en ? `Talk to a person directly.${SUPPORT_HOURS ? ` Hours: ${SUPPORT_HOURS}.` : ''}` : `直接联系客服人员。${SUPPORT_HOURS ? `服务时间：${SUPPORT_HOURS}。` : ''}`) : (en ? 'Live support is opening soon. Until then, please leave your question above.' : '人工服务即将开放。在此之前，请先在上面留下你的问题。')}</p>
      <div className="mt-3">{SUPPORT_URL
        ? <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" className="btn-gold profile-button inline-flex w-full items-center justify-center">{en ? 'Contact support' : '联系人工客服'}</a>
        : <button type="button" disabled className="btn-gold profile-button w-full opacity-45">{en ? 'Opening soon' : '即将开放'}</button>}</div>
      <p className="mt-3 text-[12px] leading-5 text-[var(--profile-muted)]">{en ? 'Support never messages you first, never asks for your private key or seed phrase, and never asks you to send funds to a person.' : '客服不会主动私信你，不会索要私钥或助记词，也不会让你向个人转账。'}</p>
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
