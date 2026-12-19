'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowUp, ChevronRight, Headset } from 'lucide-react'
import { SUPPORT_AGENTS, type SupportAgent } from '@/lib/support-agents'
import { AgentQr } from './agent-qr'
import { HumanSheet, TicketForm } from './support-ticket'
import { TICKETS_ENABLED, TICKET_TYPE_FOR } from '@/lib/support-tickets'
import { answer, type Reply } from '@/lib/assistant/match'
import { STARTERS, type KbLink, type Pair } from '@/lib/assistant/kb'
import { useLang } from './lang-provider'
import { ProfilePageHeader } from './profile-ui'
import { GuideList } from './guide-steps'
import { GUIDE_FOR_ANSWER, type GuideStepId } from '@/lib/guide'

type Msg = { id: number; from: 'me' | 'bot'; text: string; links?: KbLink[]; suggestions?: Pair[]; agents?: boolean; matched?: string | null; guide?: GuideStepId | null }
const AVATAR = '/assets/avatars/default-monkey.jpg'
/** 这一次打开页面里的对话；换页再回来还在，关掉网页就清空 */
let saved: Msg[] | null = null

/** 这两类回答下面列出官方客服的头像，方便用户核对真假 */
const SHOW_AGENTS = new Set(['scam', 'verify'])
const agentName = (a: SupportAgent, en: boolean) => en ? a.nameEn : a.name

/**
 * 客服中心 = AI 悟空小助手：打开就是对话框。回答来自本地题库（lib/assistant），不接大模型、不读个人数据。
 * 人工客服只在两处出现：右上角「转人工」，以及小助手答不了 / 需要人工处理的回答下面的按钮——
 * 点了先选客服（DeBox 客服、QQ 客服），再弹出那位客服的名片（头像、二维码、去 DeBox 联系 / 去 QQ 添加）。
 */
export function AssistantChat() {
  const { lang } = useLang()
  const en = lang === 'en'
  const t = (p: Pair) => en ? p[1] : p[0]
  const hello: Msg = { id: 0, from: 'bot', guide: null, text: en ? 'Hi! I\'m the AI Wukong Assistant. Ask me anything about AI Wukong, or tap a question below.' : '你好呀！我是 AI 悟空小助手。召唤、打款、修炼、充值、转账、团队奖励……有什么想问的尽管问，或者点下面的问题。', suggestions: STARTERS }
  const [msgs, setMsgs] = useState<Msg[]>(() => saved ?? [hello])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [agent, setAgent] = useState<SupportAgent | null>(null)
  // 转人工：有留言通道时先二选一（DeBox / 留言），没有就直接分配 DeBox 客服
  const [sheet, setSheet] = useState<number | null>(null)
  const [form, setForm] = useState<number | null>(null)
  // 转人工：先让用户自己选客服；留言接口开通后，同一个弹窗里还能选「给客服留言」
  const human = (type = 6) => setSheet(type)
  const end = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => { saved = msgs; end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [msgs, typing])
  useEffect(() => () => clearTimeout(timer.current), [])

  const ask = (q: string) => {
    const text = q.trim()
    if (!text || typing) return
    setInput('')
    setMsgs(m => [...m, { id: Date.now(), from: 'me', text }])
    setTyping(true)
    // 稍等一下再回，像在思考；按字数略微变长
    timer.current = setTimeout(() => {
      const r: Reply = answer(text, en ? 'en' : 'zh')
      setMsgs(m => [...m, { id: Date.now() + 1, from: 'bot', text: r.text, links: r.links, suggestions: r.suggestions, agents: SHOW_AGENTS.has(r.matched ?? ''), matched: r.matched, ...(r.matched && r.matched in GUIDE_FOR_ANSWER ? { guide: GUIDE_FOR_ANSWER[r.matched] } : {}) }])
      setTyping(false)
    }, 450 + Math.min(500, text.length * 15))
  }

  return <div className="assistant-page">
    <ProfilePageHeader title={en ? 'Support' : '客服中心'} />
    <div className="assistant-top">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={AVATAR} alt="" width={36} height={36} className="assistant-avatar" />
      <div className="min-w-0 flex-1"><p className="font-display text-[15px] text-[var(--gold-100)]">{en ? 'AI Wukong Assistant' : 'AI 悟空小助手'}</p><p className="text-[11.5px] text-[var(--profile-muted)]">{en ? 'AI answers · online 24/7' : 'AI 智能解答 · 7×24 在线'}</p></div>
      <button type="button" onClick={() => human()} className="assistant-human"><Headset className="size-3.5" aria-hidden />{en ? 'Live support' : '转人工'}</button>
    </div>

    <div className="assistant-log" role="log" aria-live="polite">
      {msgs.map(m => m.from === 'me'
        ? <div key={m.id} className="assistant-row is-me"><p className="assistant-bubble is-me" data-no-i18n>{m.text}</p></div>
        : <div key={m.id} className="assistant-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={AVATAR} alt="" width={30} height={30} className="assistant-avatar is-small" />
          <div className="min-w-0 max-w-[82%]">
            <p className="assistant-bubble" data-no-i18n>{m.text}</p>
            {m.guide !== undefined && <div className="assistant-guide"><p className="assistant-guide-title">{en ? 'Getting started' : '新手流程'}</p><GuideList en={en} compact highlight={m.guide} detailHref="/me/encyclopedia#guide" /></div>}
            {!!m.links?.length && m.guide === undefined && <div className="assistant-links">{m.links.map(l => l.href === '#human'
              ? <button key={l.href} type="button" onClick={() => human(TICKET_TYPE_FOR[m.matched ?? ''] ?? 6)} className="assistant-link" data-no-i18n><Headset className="size-3.5" aria-hidden />{t(l.label)}</button>
              : <Link key={l.href + l.label[0]} href={l.href} className="assistant-link" data-no-i18n>{t(l.label)}<ChevronRight className="size-3.5" aria-hidden /></Link>)}</div>}
            {m.agents && <ul className="assistant-agents">{SUPPORT_AGENTS.map(a => <li key={a.id}><button type="button" onClick={() => setAgent(a)} data-no-i18n>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.avatar} alt="" width={40} height={40} />{agentName(a, en)}</button></li>)}</ul>}
            {!!m.suggestions?.length && <div className="assistant-suggest">
              {m.id !== 0 && m.matched !== 'clarify' && m.matched !== null && <p className="assistant-suggest-title">{en ? 'You may also ask' : '你可能还想问'}</p>}
              {m.suggestions.map(s => <button key={s[0]} type="button" className="assistant-chip" onClick={() => ask(t(s))} data-no-i18n>{t(s)}</button>)}
            </div>}
          </div>
        </div>)}
      {typing && <div className="assistant-row">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={AVATAR} alt="" width={30} height={30} className="assistant-avatar is-small" />
        <p className="assistant-bubble assistant-typing" aria-label={en ? 'Typing' : '正在输入'}><span /><span /><span /></p>
      </div>}
      <div ref={end} className="assistant-end" />
    </div>

    <p className="assistant-note">{en ? 'Answers are for reference; the rules on each page prevail. Never share your seed phrase or private key.' : '回答仅供参考，以页面规则为准。任何人索要助记词、私钥都是骗子。'}</p>
    <form className="assistant-input" onSubmit={e => { e.preventDefault(); ask(input) }}>
      <input value={input} onChange={e => setInput(e.target.value.slice(0, 200))} placeholder={en ? 'Ask about AI Wukong…' : '输入你的问题…'} aria-label={en ? 'Your question' : '你的问题'} enterKeyHint="send" />
      <button type="submit" disabled={!input.trim() || typing} aria-label={en ? 'Send' : '发送'}><ArrowUp className="size-4" aria-hidden /></button>
    </form>
    {sheet !== null && <HumanSheet en={en} onClose={() => setSheet(null)} onAgent={a => { setSheet(null); setAgent(a) }} onMessage={TICKETS_ENABLED ? () => { setForm(sheet); setSheet(null) } : undefined} />}
    {form !== null && <TicketForm en={en} initialType={form} onClose={() => setForm(null)} />}
    {agent && <AgentQr agent={agent} en={en} onClose={() => setAgent(null)} />}
  </div>
}
