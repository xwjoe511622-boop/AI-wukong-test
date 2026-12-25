'use client'

import { isUid, uidOf } from '@/lib/wallet'
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { PEACH_NAME, PEACH_UNIT_TEXT, USDT_NAME } from '@/lib/game-data'
import { CURRENCY_LABEL, BUY_PEACH_STEP_CENTS, REAL_TRANSFER_STEP_CENTS, USDT_TRANSFER_FEE_CENTS, type Currency, uplineUids } from '@/lib/product-state'
import { money } from '@/lib/cultivation-preview'
import { useProduct } from './product-provider'
import { DepositPanel } from './deposit-panel'
import { PinConfirm } from './pay-pin'
import { isBscAddress, WITHDRAW_FEE_CENTS, WITHDRAW_MIN_CENTS } from '@/lib/deposit'
import { ProfileAmount, ProfileButton } from './profile-ui'

export type WalletMode = 'deposit' | 'transfer' | 'buy' | 'withdraw'
export const WALLET_MODES: [WalletMode, string][] = [['deposit', '充值'], ['withdraw', '提现'], ['transfer', '转账'], ['buy', '购买蟠桃']]
const toCents = (value: string) => /^\d+(\.\d{1,2})?$/.test(value.trim()) ? Math.round(Number(value) * 100) : NaN

/**
 * 充值 / 转账 / 购买蟠桃的弹框：在资产卡上点哪个按钮，就弹出哪个的表单，办完关掉，人还在原来的页面。
 * 全部是平台内记账。预热期：充值进来的是真实 USDT；购买是用真实 USDT 买真实蟠桃；转账可转蟠桃或 USDT（USDT 每笔另收手续费）。
 */
export function WalletDialog({ mode, onMode, onClose }: { mode: WalletMode; onMode: (mode: WalletMode) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); node?.scrollTo(0, 0); return () => node?.close() }, [])
  const { state, ready, act, notice } = useProduct()
  // 转账可转蟠桃或 USDT；USDT 每笔另收 2 USDT 手续费
  const [currency, setCurrency] = useState<Currency>('peach')
  const [amount, setAmount] = useState('')
  const [uid, setUid] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [to, setTo] = useState('')
  const [pinFor, setPinFor] = useState<'withdraw' | 'transfer' | null>(null)
  // 只显示这次打开弹框之后产生的提示，不把上一次操作的旧提示带进来
  const opened = useRef(notice)
  const fresh = notice && notice !== opened.current ? notice : ''
  const cents = toCents(amount)
  const usdt = state?.usdt ?? 0, peach = state?.balance ?? 0
  const payable = usdt
  const available = mode === 'buy' ? payable : currency === 'usdt' ? usdt : peach
  // 蟠桃：可以转给自己部族里的人或往上整条线的人，数量是 10 的倍数
  // 购买蟠桃：数量是 10 的倍数
  const stepped = mode === 'buy' || (mode === 'transfer' && (currency === 'real' || currency === 'peach'))
  const step = mode === 'buy' ? BUY_PEACH_STEP_CENTS : REAL_TRANSFER_STEP_CENTS
  const badStep = stepped && Number.isFinite(cents) && cents > 0 && cents % step !== 0
  const target = uid.trim()
  // 蟠桃按对方的 7 位 UID 转；部族里的人或自己的上级
  const validTarget = isUid(target)
  const receiver = validTarget ? (state?.members ?? []).find(m => uidOf(m.uid) === target) : undefined
  const self = !!state && validTarget && (target === state.inviteCode || target === uidOf(state.playerId))
  const upline = !!state && validTarget && uplineUids(state).includes(target)
  const isUsdt = mode === 'transfer' && currency === 'usdt'
  const fee = isUsdt ? USDT_TRANSFER_FEE_CENTS : 0
  const notDownlineAny = mode === 'transfer' && validTarget && !self && !receiver && !upline
  const underFee = isUsdt && Number.isFinite(cents) && cents > 0 && cents <= fee
  const badAmount = !Number.isFinite(cents) || cents <= 0 || cents > available || badStep || underFee
  function transfer() {
    if (!confirming) { setConfirming(true); return }
    // 核对无误后输入支付密码，密码对了才转出
    setPinFor('transfer')
  }
  return <dialog ref={ref} aria-label={WALLET_MODES.find(([id]) => id === mode)?.[1]} onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }} className="cultivation-dialog wallet-sheet">
    <button type="button" onClick={onClose} aria-label="关闭" className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    {mode === 'deposit' && <DepositPanel />}

    {mode === 'transfer' && <div role="tabpanel">
      <h2 className="font-display text-base text-[var(--gold-100)]">转账</h2>
      <div className="ledger-filter mt-3"><div role="group" aria-label="转账币种" className="ledger-filter-row is-two">{([['peach', '蟠桃'], ['usdt', 'USDT']] as [Currency, string][]).map(([id, label]) => <button type="button" key={id} aria-pressed={currency === id} onClick={() => { setCurrency(id); setAmount(''); setConfirming(false) }}>{label}</button>)}</div></div>
      <ul className="transfer-rules"><li>收款方：你的部族成员，或你的邀请人及其以上邀请人</li>{isUsdt ? <li>每笔收取 {money(USDT_TRANSFER_FEE_CENTS)} USDT 手续费，从转账数量中扣除</li> : <li>数量须为 {step / 100} 的倍数</li>}<li>需验证支付密码，转出后不可撤回；平台和客服不会要求你转账</li></ul>
      <div className="transfer-balance"><span>{isUsdt ? '可用 USDT' : '可转蟠桃'}</span><ProfileAmount cents={isUsdt ? usdt : peach} size="md" {...(isUsdt ? { currency: 'usdt' as const } : {})} /></div>
      <label htmlFor="transfer-uid" className="asset-label">对方的 UID</label>
      <div className="asset-field"><input id="transfer-uid" value={uid} onChange={e => { setUid(e.target.value.replace(/\D/g, '').slice(0, 7)); setConfirming(false) }} inputMode="numeric" placeholder="7 位数字 UID" autoComplete="off" className="num" data-no-i18n /></div>
      {target.length === 7 && !validTarget && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">UID 格式不对，请核对。</p>}
      {self && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">不能转给自己。</p>}
      {notDownlineAny && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">该 UID 不在可转账范围内，请核对。</p>}
      <label htmlFor="transfer-amount" className="asset-label">转账数量</label>
      <div className="asset-field"><input id="transfer-amount" value={amount} onChange={e => { setAmount(e.target.value); setConfirming(false) }} inputMode="decimal" placeholder={stepped ? `${step / 100} 的倍数` : '0.00'} className="num" /><span className="unit">{CURRENCY_LABEL[currency]}</span><button type="button" onClick={() => { setAmount(stepped ? String(Math.floor(available / step) * step / 100) : (available / 100).toFixed(2)); setConfirming(false) }}>{stepped ? '最多' : '全部'}</button></div>
      {badStep && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">转账数量必须是 {step / 100} 的倍数。</p>}
      {underFee && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">转账数量须大于手续费 {money(fee)} USDT。</p>}
      {isUsdt && Number.isFinite(cents) && cents > usdt && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">USDT 余额不足。</p>}
      {isUsdt && <dl className="reward-facts">
        <div><dt>手续费</dt><dd>{money(fee)} USDT / 笔</dd></div>
        <div><dt>余额扣除</dt><dd>{money(Number.isFinite(cents) && cents > 0 ? cents : 0)} USDT</dd></div>
        <div><dt>对方到账</dt><dd className="text-[var(--gold-100)]">{money(Number.isFinite(cents) && cents > fee ? cents - fee : 0)} USDT</dd></div>
      </dl>}
      {confirming && <div role="alert" className="trade-confirm mt-4 text-xs leading-6">请核对：向 UID <code className="text-[var(--gold-100)]" data-no-i18n>{target}</code> 转出 <strong className="text-[var(--gold-100)]">{money(cents)} {CURRENCY_LABEL[currency]}</strong>{isUsdt ? <>，扣 {money(fee)} 手续费后对方到账 <strong className="text-[var(--gold-100)]">{money(Math.max(0, cents - fee))} USDT</strong></> : null}。转出后无法撤回。</div>}
      <div className="mt-5 flex flex-col gap-2"><ProfileButton size="large" disabled={!ready || badAmount || notDownlineAny || !validTarget || self} onClick={transfer}>{confirming ? '确认无误，转出' : '转账'}</ProfileButton>{confirming && <ProfileButton size="large" secondary onClick={() => setConfirming(false)}>返回修改</ProfileButton>}</div>
      {pinFor === 'transfer' && <PinConfirm player={state?.playerId ?? ''} title="确认转账" busyText="转出中…" onClose={() => setPinFor(null)} onConfirm={() => { setPinFor(null); if (act({ type: 'transfer-to', currency, amountCents: cents, to: target })) { setAmount(''); setUid('') } setConfirming(false) }}>
        <dl className="pay-sign-facts">
          <div><dt>转账数量</dt><dd className="font-display text-2xl text-[var(--gold-100)]">{money(cents)} <small>{CURRENCY_LABEL[currency]}</small></dd></div>
          <div><dt>收款 UID</dt><dd className="font-mono" data-no-i18n>{target}</dd></div>
          {isUsdt && <div><dt>手续费</dt><dd>{money(fee)} USDT</dd></div>}
          {isUsdt && <div><dt>对方到账</dt><dd>{money(Math.max(0, cents - fee))} USDT</dd></div>}
        </dl>
      </PinConfirm>}
    </div>}

    {mode === 'buy' && <div role="tabpanel">
      <h2 className="font-display text-base text-[var(--gold-100)]">购买蟠桃</h2>
      <p className="mt-2 text-xs leading-6 text-[var(--profile-muted)]">用 USDT 余额购买，{PEACH_UNIT_TEXT}，立即到账。</p>
      <div className="buy-balances"><div><span>可用 USDT</span><ProfileAmount cents={payable} size="md" currency="usdt" /></div><div><span>现有蟠桃</span><ProfileAmount cents={peach} size="md" currency="peach" /></div></div>
      <label htmlFor="wallet-amount" className="asset-label">购买数量</label>
      <div className="asset-field"><input id="wallet-amount" value={amount} onChange={e => setAmount(e.target.value)} inputMode="numeric" placeholder="10 的倍数" className="num" /><span className="text-xs text-[var(--gold-200)]">{PEACH_NAME}</span><button type="button" onClick={() => setAmount(String(Math.floor(payable / BUY_PEACH_STEP_CENTS) * BUY_PEACH_STEP_CENTS / 100))}>全部</button></div>
      <div className="buy-quick mt-2" role="group" aria-label="快捷数量">{[10, 50, 100, 500].map(n => <button key={n} type="button" aria-pressed={cents === n * 100} onClick={() => setAmount(String(n))}><span className="num" data-no-i18n>{n}</span></button>)}</div>
      {badStep && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">购买数量必须是 10 的倍数，如 10、50、100。</p>}
      {Number.isFinite(cents) && cents > 0 && <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--gold-200)]">支付 <ProfileAmount cents={cents} size="sm" currency="usdt" /> → 到账 <ProfileAmount cents={cents} size="sm" currency="peach" /></p>}
      {Number.isFinite(cents) && cents > payable && <p role="alert" className="mt-2 text-xs text-[#f0a58a]">{`${USDT_NAME} 余额不足。`}</p>}
      <div className="mt-5"><ProfileButton size="large" disabled={!ready || badAmount} onClick={() => { if (act({ type: 'buy-peach', amountCents: cents })) setAmount('') }}>确认购买</ProfileButton></div>
    </div>}
    {mode === 'withdraw' && <div role="tabpanel">
      <h2 className="font-display text-base text-[var(--gold-100)]">提现 USDT</h2>
      <>
        <p className="mt-1 text-xs leading-6 text-[var(--profile-muted)]">由托管钱包转到你填写的 BSC 地址，提交时输入支付密码确认。转出和到账都会通知你，链上到账时间以网络为准。</p>
        <div className="buy-balances"><div><span>可提现 USDT</span><ProfileAmount cents={usdt} size="md" currency="usdt" /></div></div>
        <label htmlFor="withdraw-to" className="asset-label">收款地址（BSC · BEP-20）</label>
        <div className="asset-field"><input id="withdraw-to" value={to} onChange={e => setTo(e.target.value.trim())} placeholder="0x 开头的 42 位地址" autoComplete="off" spellCheck={false} className="font-mono text-xs" data-no-i18n /><button type="button" onClick={() => setTo(state?.playerId ?? '')}>我的钱包</button></div>
        {to && !isBscAddress(to) && <p role="alert" className="mt-2 text-xs text-[#f0a58a]">地址格式不对：应为 0x 开头的 42 位 BSC 地址。</p>}
        <p className="mt-2 text-[12px] leading-5 text-[#f0c27a]">只支持 BSC（BEP-20）网络。请确认收款方支持 BSC 网络的 USDT，地址填错资产无法找回。</p>
        <label htmlFor="wallet-amount" className="asset-label">提现数量</label>
        <div className="asset-field"><input id="wallet-amount" value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal" placeholder={`最低 ${money(WITHDRAW_MIN_CENTS)}`} className="num" /><span className="text-xs text-[var(--gold-200)]">USDT</span><button type="button" onClick={() => setAmount((usdt / 100).toFixed(2))}>全部</button></div>
        {Number.isFinite(cents) && cents > usdt && <p role="alert" className="mt-2 text-xs text-[#f0a58a]">USDT 余额不足。</p>}
        {Number.isFinite(cents) && cents > 0 && cents < WITHDRAW_MIN_CENTS && <p role="alert" className="mt-2 text-xs text-[#f0a58a]">最低提现 {money(WITHDRAW_MIN_CENTS)} USDT。</p>}
        <dl className="reward-facts">
          <div><dt>手续费</dt><dd>{WITHDRAW_FEE_CENTS ? `${money(WITHDRAW_FEE_CENTS)} USDT / 笔` : '暂不收取'}</dd></div>
          <div><dt>余额扣除</dt><dd>{money(Number.isFinite(cents) && cents > 0 ? cents : 0)} USDT</dd></div>
          <div><dt>到账</dt><dd className="text-[var(--gold-100)]">{money(Number.isFinite(cents) && cents > WITHDRAW_FEE_CENTS ? cents - WITHDRAW_FEE_CENTS : 0)} USDT</dd></div>
        </dl>
        <div className="mt-5"><ProfileButton size="large" disabled={!ready || !isBscAddress(to) || !Number.isFinite(cents) || cents < WITHDRAW_MIN_CENTS || cents > usdt} onClick={() => setPinFor('withdraw')}>确认提现</ProfileButton></div>
        {pinFor === 'withdraw' && <PinConfirm player={state?.playerId ?? ''} title="确认提现" busyText="提交中…" onClose={() => setPinFor(null)} onConfirm={() => { setPinFor(null); if (act({ type: 'withdraw', amountCents: cents, to })) { setAmount(''); setTo('') } }}>
          <dl className="pay-sign-facts">
            <div><dt>提现数量</dt><dd className="font-display text-2xl text-[var(--gold-100)]">{money(cents)} <small>USDT</small></dd></div>
            <div><dt>手续费 / 到账</dt><dd>{money(WITHDRAW_FEE_CENTS)} / {money(Math.max(0, cents - WITHDRAW_FEE_CENTS))} USDT</dd></div>
            <div><dt>收款地址</dt><dd className="break-all font-mono text-[12px]" data-no-i18n>{to}</dd></div>
            <div><dt>网络</dt><dd>BSC（BEP-20）</dd></div>
          </dl>
        </PinConfirm>}
      </>
    </div>}
    {mode !== 'deposit' && fresh && <p role="status" className="mt-2 text-center text-xs leading-6 text-[var(--gold-200)]">{fresh}</p>}
  </dialog>
}
