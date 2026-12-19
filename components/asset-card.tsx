'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { lockedItems, lockedTotal } from '@/lib/locked'
import { PEACH_ICON, PEACH_NAME, USDT_NAME } from '@/lib/game-data'

import { useProduct } from './product-provider'
import { useLang } from './lang-provider'

/** 蟠桃的名字：英文界面写成「IP」并在括号里给出全称 Immortal Peach */
function PeachLabel({ name }: { name: string }) {
  const { lang } = useLang()
  if (lang !== 'en') return <>{name}</>
  return <span data-no-i18n className="asset-name-en">IP<small>(Immortal Peach)</small></span>
}
import { WALLET_MODES, WalletDialog, type WalletMode } from './wallet-dialog'
import { useIncomeLanding } from './income-landing'

const fmt = (cents: number) => (cents / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * 资产卡：蟠桃和 USDT。有暂扣时在底部直接显示暂扣多少，点进去看每一笔。
 */
/**
 * actions：带上充值、转账、购买蟠桃这一排按钮，点了弹出对应的表单（弹框），办完关掉还在原页面。
 * openMode：一进来就打开哪个弹框（从别处的「去充值」之类链接过来时用）。
 */
export function AssetCard({ actions = false, openMode }: { actions?: boolean; openMode?: WalletMode } = {}) {
  const [mode, setMode] = useState<WalletMode | null>(openMode ?? null)
  const buttons = actions && <div className="asset-actions">{WALLET_MODES.map(([id, label]) => <button type="button" key={id} onClick={() => setMode(id)} className="btn-gold ornate-short" aria-haspopup="dialog">{label}</button>)}</div>
  const { state } = useProduct()
  const balance = state?.balance ?? 0
  const usdt = state?.usdt ?? 0
  const locked = lockedTotal(lockedItems(state))
  // 刚领取奖励或确认收款跳过来时：硬币飞进 USDT 余额，余额跳着涨上去（只在「我的」页这张卡上）
  const cardRef = useRef<HTMLDivElement>(null)
  const usdtRef = useRef<HTMLParagraphElement>(null)
  const landing = useIncomeLanding(usdt, usdtRef, cardRef, actions)
  const usdtShown = landing.usdtShown
  return <div className="asset-card" ref={cardRef}>
    <div className="asset-cols">
      <Link href="/me/wallet" className="asset-main" aria-label={`我的资产：${PEACH_NAME}`}>
        <p className="asset-name"><Image src={PEACH_ICON} alt="" width={26} height={26} /><PeachLabel name={PEACH_NAME} /></p>
        <p className="asset-number">{state ? fmt(balance) : '—'}</p>
      </Link>
      <Link href="/me/wallet" className="asset-main" aria-label={`我的资产：${USDT_NAME}`}>
        <p className="asset-name is-usdt">{USDT_NAME}</p>
        <p ref={usdtRef} className={`asset-number ${landing.rolling ? 'is-rolling' : ''}`}><span key={landing.rolling ? usdtShown : 'v'} className="asset-digits">{state ? fmt(usdtShown) : '—'}</span></p>
        {landing.plus > 0 && <span className="asset-plus num" aria-hidden>+{fmt(landing.plus)}</span>}
      </Link>
    </div>
    {buttons}
    {mode && <WalletDialog mode={mode} onMode={setMode} onClose={() => setMode(null)} />}
    {landing.overlay}
    <Link href="/me/locked" className="asset-locked"><span>暂扣中</span><strong>{fmt(locked)}</strong><Image src={PEACH_ICON} alt="蟠桃" width={20} height={20} /><em>查看<ChevronRight className="size-3.5" aria-hidden /></em></Link>
  </div>
}
