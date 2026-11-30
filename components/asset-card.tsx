'use client'

import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ChevronRight, CircleDollarSign } from 'lucide-react'
import { lockedItems, lockedTotal } from '@/lib/locked'
import { PEACH_ICON, PEACH_NAME, PREHEAT, REAL_PEACH_ICON, USDT_NAME, VALID_USER_MIN_PEACH } from '@/lib/game-data'

/**
 * 真实 USDT 的图标（来自开源图标库 cryptocurrency-icons，CC0）。体验 USDT 不用这个图标。
 * 留空时用通用的金色钱币图标占位。
 */
const USDT_ICON: string | null = '/assets/usdt.svg'
import { useProduct } from './product-provider'

const fmt = (cents: number) => (cents / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * 资产卡。预热期分两块：上面是真实资产——蟠桃（团队转入，可以转账）和 USDT（从钱包充值），
 * 下面是体验资产（体验蟠桃、体验 USDT，用来召唤和修炼，不能转账；青玉色，和真实的分开）。
 * 有暂扣时在底部直接显示暂扣多少，点进去看每一笔。
 */
/**
 * realActions：真实资产的操作（充值、转账），紧贴在真实资产下面；
 * trialActions：体验资产的操作（购买体验蟠桃），紧贴在体验资产下面。
 * 按钮跟着各自的资产走，一看就知道哪个按钮动的是哪一种资产。
 */
export function AssetCard({ realActions, trialActions }: { realActions?: ReactNode; trialActions?: ReactNode } = {}) {
  const { state } = useProduct()
  const balance = state?.balance ?? 0
  const usdt = state?.usdt ?? 0
  const real = state?.realPeach ?? 0
  const realUsdt = state?.realUsdt ?? 0
  const locked = lockedTotal(lockedItems(state))
  const valid = balance >= VALID_USER_MIN_PEACH * 100
  return <div className="asset-card">
    {PREHEAT && <>
      <div className="asset-cols">
        <Link href="/me/wallet?mode=transfer" className="asset-main" aria-label="我的资产：蟠桃">
          <p className="asset-name"><Image src={REAL_PEACH_ICON} alt="" width={26} height={26} />蟠桃</p>
          <p className="asset-number">{state ? fmt(real) : '—'}</p>
          <p className="asset-note is-on">可转账</p>
        </Link>
        <Link href="/me/wallet?mode=deposit" className="asset-main" aria-label="我的资产：USDT">
          <p className="asset-name is-usdt">{USDT_ICON ? <Image src={USDT_ICON} alt="" width={24} height={24} unoptimized className="!size-6 !filter-none" /> : <CircleDollarSign className="size-[22px] text-[#f3c969]" aria-hidden />}USDT</p>
          <p className="asset-number">{state ? fmt(realUsdt) : '—'}</p>
          <p className="asset-note">充值到账</p>
        </Link>
      </div>
      {realActions && <div className="asset-actions">{realActions}</div>}
      <p className="asset-divider"><span>体验资产</span><em>用于目前预热期的召唤与修炼 · 不可转账</em></p>
    </>}
    <div className={`asset-cols ${PREHEAT ? 'is-trial' : ''}`}>
      <Link href="/me/wallet" className="asset-main" aria-label={`我的资产：${PEACH_NAME}`}>
        <p className="asset-name"><Image src={PEACH_ICON} alt="" width={26} height={26} />{PEACH_NAME}</p>
        <p className="asset-number">{state ? fmt(balance) : '—'}</p>
        <p className={`asset-note ${valid ? 'is-on' : ''}`}>{valid ? '有效用户' : `满 ${VALID_USER_MIN_PEACH} 为有效用户`}</p>
      </Link>
      <Link href="/me/wallet" className="asset-main" aria-label={`我的资产：${USDT_NAME}`}>
        <p className="asset-name is-usdt">{USDT_NAME}</p>
        <p className="asset-number">{state ? fmt(usdt) : '—'}</p>
        <p className="asset-note">可用余额</p>
      </Link>
    </div>
    {(trialActions || (!PREHEAT && realActions)) && <div className={`asset-actions ${PREHEAT ? 'is-trial' : ''}`}>{!PREHEAT && realActions}{trialActions}</div>}
    <Link href="/me/locked" className="asset-locked"><span>暂扣中</span><strong>{fmt(locked)}</strong><Image src={PEACH_ICON} alt="蟠桃" width={20} height={20} /><em>查看<ChevronRight className="size-3.5" aria-hidden /></em></Link>
  </div>
}
