'use client'

import { PEACH_NAME, PREHEAT, USDT_NAME } from '@/lib/game-data'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { PAYMENT_WINDOW_HOURS, type WukongLevel } from '@/lib/game-data'
import { PeachValue, UsdtValue } from './peach-value'
import { useLang } from './lang-provider'

/** 确认召唤：只说三件事——现在暂扣多少、成功后要付多少、我的余额够不够。详细规则在仙境页的「召唤规则」里 */
export function SummonPreviewConfirm({ level, cost, balance, usdt, expired, onClose, onConfirm, tomorrow }: { tomorrow?: boolean; level: WukongLevel; cost: number; balance: number; usdt: number; expired: boolean; onClose: () => void; onConfirm: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); node?.scrollTo(0, 0); return () => node?.close() }, [])
  const lock = Math.round(level.summonCost * 100)
  const blocked = expired || balance < lock || usdt < cost
  return <dialog ref={ref} aria-labelledby="summon-confirm-title" onCancel={onClose} className="cultivation-dialog">
    <h2 id="summon-confirm-title" tabIndex={-1} autoFocus className="font-display text-xl text-gold outline-none">确认召唤</h2><p className="mt-2 text-xs text-[var(--gold-200)]">{level.realm} · {level.name}</p>

    {level.lifecycleCost ? <div className="lock-total">
      <p>本次召唤暂扣</p>
      <PeachValue cents={lock} size="xl" className="lock-value" />
      <p className="lock-split">召唤失败全额退还 · 悟空进猴舍时扣除</p>
    </div> : <p className="mt-4 text-xs text-[var(--gold-200)]">本阶段召唤与修炼均不消耗蟠桃。</p>}

    <dl className="cultivation-facts mt-4">
      <div><dt>召唤成功后支付修炼值</dt><dd><UsdtValue cents={cost} size="sm" /></dd></div>
      <div><dt>{PREHEAT ? '我的蟠桃余额（体验）' : '我的蟠桃余额'}</dt><dd><PeachValue cents={balance} size="sm" muted /></dd></div>
      <div><dt>{PREHEAT ? '我的 USDT 余额（体验）' : '我的 USDT 余额'}</dt><dd><UsdtValue cents={usdt} size="sm" muted /></dd></div>
    </dl>

    <p className="mt-4 text-[12px] leading-5 text-[var(--gold-200)]/80">{tomorrow ? '明日 ' : ''}{level.summonStartTime} 系统自动匹配，不需要再操作。召唤成功后 {PAYMENT_WINDOW_HOURS} 小时内完成支付结算。</p>
    {blocked && <p role="alert" className="mt-3 text-sm text-[#f0a58a]">{expired ? '本轮召唤已截止。' : balance < lock ? `${PEACH_NAME}不足，无法参与本次召唤。` : `${USDT_NAME} 不足以支付本轮修炼值。`}</p>}
    <button type="button" className="btn-gold mt-4 w-full text-sm" disabled={blocked} onClick={onConfirm}>确认召唤</button><button type="button" className="mt-3 min-h-11 w-full text-sm text-[var(--gold-200)] underline underline-offset-4" onClick={onClose}>暂不召唤</button>
  </dialog>
}

/** 已参与召唤：告诉用户提交上了、暂扣了多少、几点自动匹配 */
export function SummonReserved({ level, paid, onClose, tomorrow }: { tomorrow?: boolean; level: WukongLevel; paid: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { lang } = useLang()
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  return <dialog ref={ref} aria-labelledby="reserved-title" onCancel={onClose} className="cultivation-dialog text-center">
    <div className="reserve-done" aria-hidden><Check className="size-8" strokeWidth={2.4} /></div>
    <h2 id="reserved-title" className="font-display text-2xl text-gold">已参与召唤</h2>
    <p className="mt-1 text-sm text-[var(--gold-100)]">等待匹配</p>
    <p className="mt-2 text-sm text-[var(--gold-200)]">{level.realm} · {level.name}</p>
    {paid > 0 && <div className="lock-total"><p>已暂扣</p><PeachValue cents={paid} size="xl" className="lock-value" /><p className="lock-split">召唤失败全额退还 · 悟空进猴舍时扣除</p></div>}
    <p className="mt-4 text-sm leading-7 text-[var(--gold-100)]" data-no-i18n>{lang === 'en'
      ? <><strong className="font-latin text-base text-gold">{tomorrow ? 'Tomorrow ' : ''}{level.summonStartTime}</strong> Beijing time: the system will match you automatically. Watch for the result notice. If you are matched, pay within {PAYMENT_WINDOW_HOURS} hour{PAYMENT_WINDOW_HOURS > 1 ? 's' : ''}.</>
      : <>北京时间<strong className="font-latin text-base text-gold">{tomorrow ? ' 明日' : ''} {level.summonStartTime}</strong>，系统将自动为您匹配，请留意结果通知。召唤成功后，请在 {PAYMENT_WINDOW_HOURS} 小时内完成支付。</>}</p>
    <button autoFocus type="button" className="btn-gold mt-5 w-full text-sm" onClick={onClose}>知道了</button>
    <Link href="/me/summons" className="mt-2 flex min-h-11 items-center justify-center text-sm text-[var(--gold-200)] underline underline-offset-4">查看召唤记录</Link>
  </dialog>
}
