'use client'

import { uidOf } from '@/lib/wallet'
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { PEACH_NAME, PEACH_UNIT_TEXT, PREHEAT, USDT_NAME } from '@/lib/game-data'
import { CURRENCY_LABEL, BUY_PEACH_STEP_CENTS, REAL_TRANSFER_STEP_CENTS, type Currency } from '@/lib/product-state'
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
 * 全部是平台内记账。预热期：充值进来的是真实 USDT；购买是用真实 USDT 买真实蟠桃；转账只转真实蟠桃。
 */
export function WalletDialog({ mode, onMode, onClose }: { mode: WalletMode; onMode: (mode: WalletMode) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); node?.scrollTo(0, 0); return () => node?.close() }, [])
  const { state, ready, act, notice } = useProduct()
  const [currency, setCurrency] = useState<Currency>(PREHEAT ? 'real' : 'usdt')
  const [amount, setAmount] = useState('')
  const [uid, setUid] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [to, setTo] = useState('')
  const [pinFor, setPinFor] = useState<'withdraw' | null>(null)
  // 只显示这次打开弹框之后产生的提示，不把上一次操作的旧提示带进来
  const opened = useRef(notice)
  const fresh = notice && notice !== opened.current ? notice : ''
  const cents = toCents(amount)
  const usdt = state?.usdt ?? 0, peach = state?.balance ?? 0, real = state?.realPeach ?? 0, realUsdt = state?.realUsdt ?? 0
  // 预热期购买蟠桃：花的是充值进来的真实 USDT，买到的是真实蟠桃
  const [buyTrial, setBuyTrial] = useState(false)
  const payable = PREHEAT ? (buyTrial ? usdt : realUsdt) : usdt
  const available = mode === 'buy' ? payable : currency === 'usdt' ? usdt : currency === 'real' ? real : peach
  // 真实蟠桃：只能转给团队里的上级或下级，数量是 50 的倍数
  // 购买蟠桃：数量是 10 的倍数
  const stepped = mode === 'buy' || (mode === 'transfer' && (currency === 'real' || currency === 'peach'))
  const step = mode === 'buy' ? BUY_PEACH_STEP_CENTS : REAL_TRANSFER_STEP_CENTS
  const badStep = stepped && Number.isFinite(cents) && cents > 0 && cents % step !== 0
  const target = uid.trim()
  // 蟠桃和 USDT 都按对方钱包地址转；蟠桃只能转给团队里的上级或下级
  const validTarget = isBscAddress(target)
  const same = (a?: string) => !!a && a.toLowerCase() === target.toLowerCase()
  const receiver = (state?.members ?? []).find(m => same(m.uid))
  const upline = !!state && (same(state.inviterAddress) || (!!state.inviter && validTarget && uidOf(target) === state.inviter))
  const notDownline = mode === 'transfer' && stepped && validTarget && !receiver && !upline
  const badAmount = !Number.isFinite(cents) || cents <= 0 || cents > available || badStep
  const pick = (next: WalletMode) => { onMode(next); setConfirming(false); setAmount('') }
  function transfer() {
    if (!confirming) { setConfirming(true); return }
    if (act({ type: 'transfer-to', currency, amountCents: cents, to: target })) { setAmount(''); setUid('') }
    setConfirming(false)
  }
  return <dialog ref={ref} aria-label={WALLET_MODES.find(([id]) => id === mode)?.[1]} onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }} className="cultivation-dialog wallet-sheet">
    <button type="button" onClick={onClose} aria-label="关闭" className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    {mode === 'deposit' && <DepositPanel />}

    {mode === 'transfer' && <div role="tabpanel">
      <h2 className="font-display text-base text-[var(--gold-100)]">转账</h2>
      {PREHEAT ? <>
        <p className="mt-1 text-xs leading-6 text-[var(--profile-muted)]">填对方的钱包地址。蟠桃只能转给自己团队里的上级或下级，数量须为 {step / 100} 的倍数。体验蟠桃和体验 USDT 不能转账。</p>
        <div className="transfer-balance"><span>可转蟠桃</span><ProfileAmount cents={real} size="md" currency="real" /></div>
      </> : <>
        <span className="asset-label !mt-3">转哪种资产</span>
        <div role="group" aria-label="转账资产" className="asset-pick">{(['usdt', 'peach'] as const).map(id => <button type="button" key={id} aria-pressed={currency === id} onClick={() => { setCurrency(id); setConfirming(false) }}>{CURRENCY_LABEL[id]}<strong>{money(id === 'usdt' ? usdt : peach)}</strong></button>)}</div>
      </>}
      <label htmlFor="transfer-uid" className="asset-label">{stepped ? '对方的钱包地址（团队里的上级或下级）' : '对方的钱包地址'}</label>
      <div className="asset-field"><input id="transfer-uid" value={uid} onChange={e => { setUid(e.target.value.replace(/\s/g, '').slice(0, 42)); setConfirming(false) }} placeholder="0x 开头的 42 位地址" autoComplete="off" autoCapitalize="off" spellCheck={false} className="font-mono !text-[12px] !tracking-normal" data-no-i18n /></div>
      {target && !validTarget && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">地址格式不对：应为 0x 开头的 42 位地址。</p>}
      {validTarget && (receiver || upline) && <p className="mt-2 text-xs leading-5 text-[var(--profile-muted)]">{upline ? '我的上级' : '我的下级'} · UID <span className="num" data-no-i18n>{uidOf(target)}</span></p>}
      {notDownline && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">这个地址不在你的团队里。蟠桃只能转给自己团队里的上级或下级。</p>}
      <label htmlFor="transfer-amount" className="asset-label">转账数量</label>
      <div className="asset-field"><input id="transfer-amount" value={amount} onChange={e => { setAmount(e.target.value); setConfirming(false) }} inputMode="decimal" placeholder={stepped ? `${step / 100} 的倍数` : '0.00'} className="num" /><span className="unit">{CURRENCY_LABEL[currency]}</span><button type="button" onClick={() => { setAmount(stepped ? String(Math.floor(available / step) * step / 100) : (available / 100).toFixed(2)); setConfirming(false) }}>{stepped ? '最多' : '全部'}</button></div>
      {badStep && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">转账数量必须是 {step / 100} 的倍数。</p>}
      {confirming && <div role="alert" className="trade-confirm mt-4 text-xs leading-6">请核对：向 <code className="break-all text-[var(--gold-100)]" data-no-i18n>{target}</code> 转出 <strong className="text-[var(--gold-100)]">{money(cents)} {CURRENCY_LABEL[currency]}</strong>。转出后无法撤回。</div>}
      <div className="mt-5 flex flex-col gap-2"><ProfileButton size="large" disabled={!ready || badAmount || notDownline || !validTarget} onClick={transfer}>{confirming ? '确认无误，转出' : '转账'}</ProfileButton>{confirming && <ProfileButton size="large" secondary onClick={() => setConfirming(false)}>返回修改</ProfileButton>}</div>
    </div>}

    {mode === 'buy' && <div role="tabpanel">
      <h2 className="font-display text-base text-[var(--gold-100)]">购买蟠桃</h2>
      {PREHEAT && <div role="group" aria-label="用哪种 USDT 购买" className="relation-filter is-validity mt-2">{([[false, 'USDT 买蟠桃'], [true, '体验 USDT 买体验蟠桃']] as const).map(([trial, label]) => <button type="button" key={label} aria-pressed={buyTrial === trial} onClick={() => { setBuyTrial(trial); setAmount('') }}>{label}</button>)}</div>}
      <p className="mt-2 text-xs leading-6 text-[var(--profile-muted)]">{PREHEAT ? (buyTrial ? '用体验 USDT 购买体验蟠桃，1 体验蟠桃 = 1 体验 USDT，立即到账，只能用于召唤与修炼，不能转账。' : '用充值进来的 USDT 购买蟠桃，1 蟠桃 = 1 USDT，立即到账。买到的蟠桃可以转账。') : `用 USDT 余额购买，${PEACH_UNIT_TEXT}，立即到账。`}</p>
      <div className="buy-balances"><div><span>{PREHEAT && buyTrial ? '可用体验 USDT' : '可用 USDT'}</span><ProfileAmount cents={payable} size="md" currency={PREHEAT && !buyTrial ? 'real_usdt' : 'usdt'} /></div><div><span>{PREHEAT ? (buyTrial ? '现有体验蟠桃' : '现有蟠桃') : '现有蟠桃'}</span><ProfileAmount cents={PREHEAT && !buyTrial ? real : peach} size="md" currency={PREHEAT && !buyTrial ? 'real' : 'peach'} /></div></div>
      <label htmlFor="wallet-amount" className="asset-label">购买数量</label>
      <div className="asset-field"><input id="wallet-amount" value={amount} onChange={e => setAmount(e.target.value)} inputMode="numeric" placeholder="10 的倍数" className="num" /><span className="text-xs text-[var(--gold-200)]">{PREHEAT ? (buyTrial ? '体验蟠桃' : '蟠桃') : PEACH_NAME}</span><button type="button" onClick={() => setAmount(String(Math.floor(payable / BUY_PEACH_STEP_CENTS) * BUY_PEACH_STEP_CENTS / 100))}>全部</button></div>
      <div className="buy-quick mt-2" role="group" aria-label="快捷数量">{[10, 50, 100, 500].map(n => <button key={n} type="button" aria-pressed={cents === n * 100} onClick={() => setAmount(String(n))}><span className="num" data-no-i18n>{n}</span></button>)}</div>
      {badStep && <p role="alert" className="mt-2 text-xs leading-5 text-[#f0a58a]">购买数量必须是 10 的倍数，如 10、50、100。</p>}
      {Number.isFinite(cents) && cents > 0 && <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--gold-200)]">支付 <ProfileAmount cents={cents} size="sm" currency={PREHEAT && !buyTrial ? 'real_usdt' : 'usdt'} /> → 到账 <ProfileAmount cents={cents} size="sm" currency={PREHEAT && !buyTrial ? 'real' : 'peach'} /></p>}
      {Number.isFinite(cents) && cents > payable && <p role="alert" className="mt-2 text-xs text-[#f0a58a]">{PREHEAT ? (buyTrial ? '体验 USDT 不足。' : <>USDT 余额不足，<button type="button" className="underline underline-offset-2" onClick={() => pick('deposit')}>先去充值</button></>) : `${USDT_NAME} 余额不足。`}</p>}
      <div className="mt-5"><ProfileButton size="large" disabled={!ready || badAmount} onClick={() => { if (act({ type: 'buy-peach', amountCents: cents, ...(PREHEAT && buyTrial ? { source: 'trial' as const } : {}) })) setAmount('') }}>确认购买</ProfileButton></div>
    </div>}
    {mode === 'withdraw' && <div role="tabpanel">
      <h2 className="font-display text-base text-[var(--gold-100)]">提现 USDT</h2>
      {PREHEAT ? <>
        <p className="mt-1 text-xs leading-6 text-[var(--profile-muted)]">正式开启后，可以把 USDT 余额提现到任意 BSC（BEP-20）地址，提交时输入 6 位支付密码确认。体验 USDT 只用于体验流程，不能提现。</p>
        <div className="mt-5"><ProfileButton size="large" disabled>正式版开放</ProfileButton></div>
      </> : <>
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
        <p className="mt-2 text-[12px] text-[var(--profile-muted)]">手续费：{WITHDRAW_FEE_CENTS ? `${money(WITHDRAW_FEE_CENTS)} USDT` : '暂不收取'}</p>
        <div className="mt-5"><ProfileButton size="large" disabled={!ready || !isBscAddress(to) || !Number.isFinite(cents) || cents < WITHDRAW_MIN_CENTS || cents > usdt} onClick={() => setPinFor('withdraw')}>确认提现</ProfileButton></div>
        {pinFor === 'withdraw' && <PinConfirm player={state?.playerId ?? ''} title="确认提现" busyText="提交中…" onClose={() => setPinFor(null)} onConfirm={() => { setPinFor(null); if (act({ type: 'withdraw', amountCents: cents, to })) { setAmount(''); setTo('') } }}>
          <dl className="pay-sign-facts">
            <div><dt>提现数量</dt><dd className="font-display text-2xl text-[var(--gold-100)]">{money(cents)} <small>USDT</small></dd></div>
            <div><dt>收款地址</dt><dd className="break-all font-mono text-[12px]" data-no-i18n>{to}</dd></div>
            <div><dt>网络</dt><dd>BSC（BEP-20）</dd></div>
          </dl>
        </PinConfirm>}
      </>}
    </div>}
    {mode !== 'deposit' && fresh && <p role="status" className="mt-2 text-center text-xs leading-6 text-[var(--gold-200)]">{fresh}</p>}
  </dialog>
}
