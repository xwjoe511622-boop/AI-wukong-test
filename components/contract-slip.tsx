'use client'

import { PEACH_ICON } from '@/lib/game-data'
import { PEACH_NAME, PREHEAT, USDT_NAME } from '@/lib/game-data'
import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { Bot, ChevronDown, CircleHelp, Hourglass } from 'lucide-react'
import { AgentIntro } from './agent-intro'
import { DAY, RULES, money, dateTime, custodyQuote, dayIndex, delaySlots, due, endsAt, inCustody, penaltyCents, journal, liveCents, phase, profitAfter, settlement, progress, shownDays, streak, trainedDays, type Contract } from '@/lib/cultivation-preview'
import { useCultivationPreview } from './cultivation-preview-provider'
import { PeachValue, UsdtValue } from './peach-value'
import { AI_CUSTODY_FEE_PCT, cycleText } from '@/lib/game-data'
import { durationText } from '@/lib/summon-preview'
import { liveTradeFor, nextMatchAfter } from '@/lib/trade'
import { useProduct } from './product-provider'
import { useSound } from '@/lib/sound'
import { HoldButton } from './hold-button'
import { keeperCount, speech } from '@/lib/wukong-voice'
import { useLang } from './lang-provider'

function countdown(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(Math.max(0, ms) / DAY)}天 ${[Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, '0')).join(':')}`
}

/** 同类型角色以召唤日期、修炼值和进度区分，不显示编号。 */
/** 阶段越高，运功越久（毫秒）：石灵一按就成，无极大圣要沉住气 */
const HOLD_BY_STAGE: Record<string, number> = { stone_spirit: 1000, spirit_monkey: 1200, wukong: 1400, battle_wukong: 1700, great_sage: 2000, destiny_sage: 2300, infinite_sage: 2600 }

/** compact：本室有多只悟空、上下排成一列时用——省掉修炼手记等次要内容，让下面几只尽量露在一屏里 */
export function ContractSlip({ contract: c, compact = false }: { contract: Contract; compact?: boolean }) {
  const { now, act, state } = useCultivationPreview()
  const product = useProduct()
  const trades = product.state?.trades ?? []
  const trade = liveTradeFor(trades, c.id)
  // 上一位承接人逾期未支付：召唤蟠桃已转给我，次日优先匹配
  const missed = trades.some(t => t.contractId === c.id && t.status === 'overdue')
  const rule = RULES[c.stage]
  const status = phase(c, now)
  const p = progress(c, now)
  const notes = journal(c, now)
  // 每天自己点修炼：点了才扣当天的蟠桃、才有当天的修炼加成；漏了悟空停在原进度，晚一天完成
  const canTrain = due(c, now) > 0
  const trained = new Set(trainedDays(c))
  // 进度珠按「修了第几次」排：漏修不占珠子，悟空停在原地，所以珠子只看修了几次
  const step = (i: number) => Math.floor(i / rule.dayFactor)
  const current = p.done ? -1 : dayIndex(c, now)
  const order = [...trained].sort((a, b) => a - b)
  const arrived = order.filter(i => p.done || i <= current).length
  const delay = delaySlots(c, now)
  const fine = status === '待缴罚款' ? penaltyCents(c, now) : 0
  // 交给 AI 托管后，还没到的天已经记为「会修炼」，但「已修炼几天」只数已经到了的天
  const custody = inCustody(c)
  const held = new Set(c.custodyDays ?? [])
  const doneDays = shownDays(c.stage, custody ? [...trained].filter(i => p.done || i <= current).length : c.completed)
  // AI 托管修炼的报价：余下几天、一次扣多少蟠桃、结算时收多少托管费
  const offer = custodyQuote(c, now)
  const [asking, setAsking] = useState(false)
  const [agentHelp, setAgentHelp] = useState(false)
  const entrust = () => { act({ type: 'custody', id: c.id, expected: offer.cost }); play('breakthrough'); setAsking(false); if (canTrain) setBurst(n => n + 1) }
  const short = state.balance < rule.daily
  const run = streak(c, now)
  const { play } = useSound()
  const { lang } = useLang()
  // 它说的话有中英两版，按当前语言取
  const say = (line: [string, string]) => line[lang === 'en' ? 1 : 0]
  const keepers = keeperCount(c)
  const [burst, setBurst] = useState(0)
  const [roll, setRoll] = useState<string | null>(null)
  const train = () => {
    act({ type: 'train', ids: [c.id], accelerate: false, expected: rule.daily })
    play('breakthrough')
    setBurst(n => n + 1)
  }
  // 修炼那一刻：修炼值的小数快速滚动一小段
  useEffect(() => {
    if (!burst) return
    const started = Date.now()
    const id = setInterval(() => { if (Date.now() - started > 1100) { setRoll(null); clearInterval(id) } else setRoll(String(Math.floor(Math.random() * 100)).padStart(2, '0')) }, 60)
    return () => { clearInterval(id); setRoll(null) }
  }, [burst])
  // 修炼值在眼前慢慢涨，和全站一样精确到分（两位小数）；数字来自和传承结算同一个算法
  const [whole, fraction] = (liveCents(c, now) / 100).toFixed(2).split('.')
  // 算清楚：每修炼一天涨多少、按现在修炼的天数期满是多少、扣掉手续费到手多少——三个数和最后的传承结算一分不差
  const fullGrowth = profitAfter(c, rule.days), perDay = fullGrowth / p.total, perDayExact = fullGrowth % p.total === 0
  const final = settlement(c)
  return <article className={`contract-slip ${status === '修炼中' && canTrain ? 'is-due' : 'is-done'} ${burst ? 'is-burst' : ''}`} aria-label={`${rule.name}修炼台`}>
    {burst > 0 && <Image key={burst} src={PEACH_ICON} alt="" width={34} height={34} className="slip-fly" aria-hidden />}
    {burst > 0 && rule.daily > 0 && <p key={`s${burst}`} className="slip-spent" role="status">−{(rule.daily / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}<Image src={PEACH_ICON} alt="蟠桃" width={26} height={26} /></p>}
    <header className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4"><h2 className="font-display text-base font-semibold text-[var(--gold-100)]">{rule.name}<span className="ml-2 text-[12px] font-normal text-stone-400">{dateTime(c.started)} 召唤</span></h2><span className={`house-chip ${status === '传承完成' || status === '待缴罚款' ? 'is-claim' : ''}`}>{status === '传承完成' ? '待确认收款' : status === '传承中' && !trade ? '待召唤' : status}</span></header>

    <section aria-label="修炼值" className="px-4 pt-4 text-center">
      <p className="text-[12px] tracking-wide text-[var(--gold-200)]/80">修炼值</p>
      <p key={`v${burst}`} className={`slip-value ${burst ? 'is-surge' : ''}`} aria-live="off">{Number(whole).toLocaleString('zh-CN')}<span>.{roll ?? fraction}</span><em className="unit not-italic">USDT</em></p>
      <p className="mt-1 text-[12px] text-stone-400">已修炼 {doneDays} / {p.total} 天 · 每天都修炼可得修炼加成 +{rule.gain}%</p>
      {keepers > 1 && !compact && <p className="mt-0.5 text-[12px] text-stone-500">经过 {keepers} 位召唤者</p>}
    </section>

    <section aria-label="修炼进度" className="px-4 pt-4">
      <ol className="slip-beads" aria-label={`共 ${p.total} 天，已修炼 ${doneDays} 天${p.done ? '' : `，现在是第 ${p.day} 天`}`}>{Array.from({ length: p.total }, (_, i) => <li key={i} className={step(i) < arrived ? `is-lit ${burst && step(i) === arrived - 1 && trained.has(current) ? 'is-pop' : ''}` : step(i) < order.length ? 'is-held' : step(i) === arrived && !p.done ? 'is-now' : ''} />)}</ol>
      <p className="mt-2.5 flex items-center justify-between text-xs text-[var(--gold-200)]"><span>{p.done ? `修炼已完成 · 共修炼 ${doneDays} 天${delay ? ` · 延期 ${delay} 天` : ''}` : `${delay ? `已延期 ${delay} 天 · ` : ''}第 ${p.day} 天 / 共 ${p.total} 天 · ${canTrain ? (rule.days > 1 ? '今日还没修炼' : '还没修炼') : (rule.days > 1 ? '今日已修炼' : '已修炼')}`}</span>{!p.done && <span className="num text-[var(--gold-100)]">{countdown(endsAt(c, now) - now)}</span>}</p>
    </section>

    <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
      {status === '修炼中' && (canTrain ? <>
        <HoldButton onDone={train} disabled={short} charge ms={HOLD_BY_STAGE[c.stage] ?? 1400} label={`按住修炼${rule.daily > 0 ? `，消耗 ${rule.daily / 100} 蟠桃` : ''}`}>按住{rule.dayFactor > 1 ? `修炼 ${rule.dayFactor} 天` : '修炼'}{rule.daily > 0 && <> · 消耗 <PeachValue cents={rule.daily} size="sm" /></>}</HoldButton>
        <p className={`text-center text-[12px] leading-5 ${short ? 'text-[#f0a58a]' : 'text-stone-400'}`}>{short ? (PREHEAT ? '体验蟠桃不足，这次修炼不了。' : <>蟠桃不足，<Link href="/me/wallet?mode=buy" className="underline underline-offset-2">去购买蟠桃</Link></>) : rule.days > 1 ? '按住不放，运功完成才算；今天不修就晚一天完成。' : '按住不放，运功完成才算；今天不修就晚一天完成。'}</p>
      </> : <p className="rounded-lg border border-[var(--gold-600)]/30 bg-black/30 py-2.5 text-center text-xs text-[var(--gold-100)]"><span className="inline-flex flex-wrap items-center justify-center gap-1">{rule.days > 1 ? '今日已修炼' : '已修炼'} ✓{rule.daily > 0 && <> · 本次消耗 <PeachValue cents={rule.daily} size="sm" /></>}</span>{rule.days > 1 && run > 1 ? ` · 已连续修炼 ${shownDays(c.stage, run)} 天` : ''}{custody ? '' : rule.days > 1 && current < rule.days - 1 ? ' · 明天记得再来' : ''}</p>)}
      {status === '修炼中' && custody && <p className="slip-custody-on"><Bot className="size-4 shrink-0" aria-hidden /><span>AI Agent 修炼中 · 每日自动运功，直到修满</span></p>}
      {status === '修炼中' && offer.days > 0 && (asking ? <div role="alert" className="trade-confirm text-xs leading-6">
        <p className="font-display text-sm text-[var(--gold-100)]">启动 AI Agent · 悟空分身</p>
        <dl className="cultivation-facts mt-2">
          <div><dt>AI Agent 修炼天数</dt><dd>余下 {shownDays(c.stage, offer.days)} 天</dd></div>
          <div><dt>现在一次消耗</dt><dd>{offer.cost > 0 ? <PeachValue cents={offer.cost} size="xs" /> : '不消耗'}</dd></div>
          <div><dt>{`AI Agent 服务费（全部修炼增长的 ${AI_CUSTODY_FEE_PCT}%）`}</dt><dd data-no-i18n>{`−${money(offer.fee)} USDT`}</dd></div>
        </dl>
        <p className="mt-2 text-stone-300">AI Agent 服务费按这只悟空期满的全部修炼增长算，不管之前自己修了几天；传承结算时扣，现在不收。从今天起连续修满，不会再延期；之前已经延期的天数照样要缴罚款。启动后不可撤回。</p>
        {state.balance < offer.cost && <p className="mt-1 text-[#f0a58a]">{PREHEAT ? '体验蟠桃不足，暂时无法启动 AI Agent。' : '蟠桃不足，暂时无法启动 AI Agent。'}</p>}
        <div className="mt-3 flex gap-2"><button type="button" className="cultivation-primary flex-1" disabled={state.balance < offer.cost} onClick={entrust}>启动 AI Agent</button><button type="button" className="cultivation-secondary flex-1" onClick={() => setAsking(false)}>再想想</button></div>
      </div> : <div className="slip-custody">
        <div className="flex items-center gap-2">
          <button type="button" className="cultivation-secondary flex-1" onClick={() => setAsking(true)}><Bot className="mr-1.5 inline size-4 align-[-3px]" aria-hidden />AI Agent 修炼</button>
          <button type="button" className="agent-help" aria-label="什么是 AI Agent" onClick={() => setAgentHelp(true)}><CircleHelp className="size-4" aria-hidden /></button>
        </div>
        <p>派出悟空分身 · 你的专属 AI Agent</p>
      </div>)}
      {agentHelp && <AgentIntro onClose={() => setAgentHelp(false)} />}
      {status === '传承中' && (trade ? <Link href={`/me/trades/${encodeURIComponent(trade.id)}`} className="flex flex-col items-center gap-1 text-center text-xs text-[var(--gold-200)]"><span className="flex items-center gap-2"><Hourglass className="size-4" aria-hidden />传承中 · 已匹配承接人，等待对方支付</span><span className="text-[12px] text-stone-400">支付剩余 <span className="num text-[var(--gold-100)]">{durationText(Math.max(0, trade.deadline - now))}</span> · 查看交易</span></Link>
        : <p className="flex flex-col items-center gap-1 text-center text-xs text-[var(--gold-200)]"><span className="flex items-center gap-2"><Hourglass className="size-4" aria-hidden />{missed ? '承接人逾期未支付 · 次日优先匹配' : '待召唤 · 等待下一轮召唤匹配承接人'}</span><span className="text-[12px] text-stone-400">预计 {dateTime(nextMatchAfter(c.stage, Math.max(endsAt(c, now), now)))} 匹配</span></p>)}
      {status === '传承完成' && trade && <Link href={`/me/trades/${encodeURIComponent(trade.id)}`} className="cultivation-primary flex w-full items-center justify-center">承接人已支付 · 去确认收款</Link>}
      {/* 修炼完成但有延期：先缴罚款（延期几天罚几天的修炼蟠桃），缴清才进入传承匹配 */}
      {status === '待缴罚款' && <div role="alert" className="trade-confirm text-xs leading-6">
        <p className="font-display text-sm text-[var(--gold-100)]">修炼已完成 · 延期 {delay} 天</p>
        <dl className="cultivation-facts mt-2">
          <div><dt>延期罚款（{delay} 天的修炼蟠桃）</dt><dd><PeachValue cents={fine} size="xs" /></dd></div>
        </dl>
        <p className="mt-2 text-stone-300">漏修不扣收益，只是晚完成。缴清罚款后，这只悟空进入下一轮传承匹配。</p>
        {state.balance < fine ? <p className="mt-2 text-[#f0a58a]">{PREHEAT ? '体验蟠桃不足，暂时缴不了。' : <>蟠桃不足，<Link href="/me/wallet?mode=buy" className="underline underline-offset-2">去购买蟠桃</Link></>}</p>
          : <button type="button" className="cultivation-primary mt-3 w-full" onClick={() => { act({ type: 'penalty', id: c.id, expected: fine }); play('breakthrough') }}>缴纳罚款 {money(fine)} 蟠桃</button>}
      </div>}

      {!compact && <section aria-label="修炼手记" className="border-t border-[var(--gold-600)]/25 pt-3">
        <h3 className="text-[12px] tracking-wide text-[var(--gold-200)]/80">修炼手记</h3>
        <ol className="slip-journal">{notes.map(n => <li key={n.day} className={`${n.missed ? 'is-missed' : ''} ${burst && !n.missed && n.day === notes[0].day ? 'is-new' : ''}`}><span>第{n.day}日</span>{n.missed ? n.text : <q data-no-i18n>{say(speech(c, step(n.day - 1))?.line ?? [n.text, n.text])}</q>}</li>)}</ol>
      </section>}
    </div>
    <details className="cultivation-details !mx-4"><summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-xs text-stone-300">修炼详情<ChevronDown className="size-4" aria-hidden /></summary><dl className="cultivation-facts pb-4"><div><dt>本轮修炼值</dt><dd><UsdtValue cents={c.principal} size="xs" muted /></dd></div><div><dt>修炼天数</dt><dd>{cycleText(rule)}</dd></div><div><dt>修炼加成</dt><dd>+{rule.gain}%</dd></div><div><dt>每日修炼消耗</dt><dd>{rule.perCycleCost ? <PeachValue cents={Math.round(rule.perCycleCost * 100)} size="xs" muted /> : '不消耗'}</dd></div><div><dt>每修炼一天</dt><dd data-no-i18n>{`${perDayExact ? '' : lang === 'en' ? '≈ ' : '约 '}+${money(Math.round(perDay))} USDT`}</dd></div><div><dt>已修炼</dt><dd>{doneDays} / {p.total} 天</dd></div><div><dt>{custody ? '修炼加成（含托管天数）' : '已修炼的加成'}</dt><dd data-no-i18n>{`+${money(final.profit)} USDT`}</dd></div><div><dt>期满修炼值</dt><dd><UsdtValue cents={c.principal + final.profit} size="xs" muted /></dd></div>{custody && <div><dt>{`AI Agent 服务费（修炼加成的 ${AI_CUSTODY_FEE_PCT}%）`}</dt><dd data-no-i18n>{`−${money(final.custodyFee)} USDT`}</dd></div>}<div><dt>传承所得</dt><dd><UsdtValue cents={final.received} size="xs" muted /></dd></div><div><dt>已消耗修炼蟠桃</dt><dd>{rule.perCycleCost ? <PeachValue cents={c.completed * rule.daily} size="xs" muted /> : '不消耗'}</dd></div></dl></details>
  </article>
}
