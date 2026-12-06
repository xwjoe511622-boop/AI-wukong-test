'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ChevronRight, CircleDollarSign } from 'lucide-react'
import { lockedItems, lockedTotal } from '@/lib/locked'
import { PEACH_ICON, PEACH_NAME, PREHEAT, REAL_PEACH_ICON, USDT_NAME } from '@/lib/game-data'

/**
 * 真实 USDT 的图标（来自开源图标库 cryptocurrency-icons，CC0）。体验 USDT 不用这个图标。
 * 留空时用通用的金色钱币图标占位。
 */
const USDT_ICON: string | null = '/assets/usdt.svg'
import { useProduct } from './product-provider'
import { useLang } from './lang-provider'

/** 蟠桃的名字：英文界面写成「IP」并在括号里给出全称 Immortal Peach */
function PeachLabel({ name }: { name: string }) {
  const { lang } = useLang()
  if (lang !== 'en') return <>{name}</>
  return <span data-no-i18n className="asset-name-en">{name.startsWith('体验') ? 'Trial IP' : 'IP'}<small>(Immortal Peach)</small></span>
}
import { WALLET_MODES, WalletDialog, type WalletMode } from './wallet-dialog'

const fmt = (cents: number) => (cents / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * 资产卡。预热期分两块：上面是真实资产——蟠桃（团队转入，可以转账）和 USDT（从钱包充值），
 * 下面是体验资产（体验蟠桃、体验 USDT，用来召唤和修炼，不能转账；青玉色，和真实的分开）。
 * 有暂扣时在底部直接显示暂扣多少，点进去看每一笔。
 */
/**
 * actions：带上充值、转账、购买蟠桃这一排按钮，点了弹出对应的表单（弹框），办完关掉还在原页面。
 * 预热期它们动的全是真实资产（充值充的是 USDT，购买是用 USDT 买蟠桃，转账转的是蟠桃），所以紧贴在真实资产下面；
 * 体验资产下面没有按钮——体验蟠桃不是买的，是用户通过邀请码进来时就有的。
 * openMode：一进来就打开哪个弹框（从别处的「去充值」之类链接过来时用）。
 */
export function AssetCard({ actions = false, openMode }: { actions?: boolean; openMode?: WalletMode } = {}) {
  const [mode, setMode] = useState<WalletMode | null>(openMode ?? null)
  const buttons = actions && <div className="asset-actions">{WALLET_MODES.map(([id, label]) => <button type="button" key={id} onClick={() => setMode(id)} className="btn-gold ornate-short" aria-haspopup="dialog">{label}</button>)}</div>
  const { state } = useProduct()
  const balance = state?.balance ?? 0
  const usdt = state?.usdt ?? 0
  const real = state?.realPeach ?? 0
  const realUsdt = state?.realUsdt ?? 0
  const locked = lockedTotal(lockedItems(state))
  return <div className="asset-card">
    {PREHEAT && <>
      <div className="asset-cols">
        <Link href="/me/wallet?mode=transfer" className="asset-main" aria-label="我的资产：蟠桃">
          <p className="asset-name"><Image src={REAL_PEACH_ICON} alt="" width={26} height={26} /><PeachLabel name="蟠桃" /></p>
          <p className="asset-number">{state ? fmt(real) : '—'}</p>
          <p className="asset-note is-on">可转账</p>
        </Link>
        <Link href="/me/wallet?mode=deposit" className="asset-main" aria-label="我的资产：USDT">
          <p className="asset-name is-usdt">{USDT_ICON ? <Image src={USDT_ICON} alt="" width={24} height={24} unoptimized className="!size-6 !filter-none" /> : <CircleDollarSign className="size-[22px] text-[#f3c969]" aria-hidden />}USDT</p>
          <p className="asset-number">{state ? fmt(realUsdt) : '—'}</p>
          <p className="asset-note">充值到账</p>
        </Link>
      </div>
      {buttons}
      <p className="asset-divider"><span>体验资产</span><em>用于目前预热期的召唤与修炼的流程体验，正式开启时会删除体验资产</em></p>
    </>}
    <div className={`asset-cols ${PREHEAT ? 'is-trial' : ''}`}>
      <Link href="/me/wallet" className="asset-main" aria-label={`我的资产：${PEACH_NAME}`}>
        <p className="asset-name"><Image src={PEACH_ICON} alt="" width={26} height={26} /><PeachLabel name={PEACH_NAME} /></p>
        <p className="asset-number">{state ? fmt(balance) : '—'}</p>
      </Link>
      <Link href="/me/wallet" className="asset-main" aria-label={`我的资产：${USDT_NAME}`}>
        <p className="asset-name is-usdt">{USDT_NAME}</p>
        <p className="asset-number">{state ? fmt(usdt) : '—'}</p>
      </Link>
    </div>
    {!PREHEAT && buttons}
    {mode && <WalletDialog mode={mode} onMode={setMode} onClose={() => setMode(null)} />}
    <Link href="/me/locked" className="asset-locked"><span>暂扣中</span><strong>{fmt(locked)}</strong><Image src={PEACH_ICON} alt="蟠桃" width={20} height={20} /><em>查看<ChevronRight className="size-3.5" aria-hidden /></em></Link>
  </div>
}
