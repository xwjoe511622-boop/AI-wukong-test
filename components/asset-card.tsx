'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { lockedItems, lockedTotal } from '@/lib/locked'
import { PEACH_NAME, PREHEAT, USDT_NAME, VALID_USER_MIN_PEACH } from '@/lib/game-data'
import { useProduct } from './product-provider'

const fmt = (cents: number) => (cents / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * 资产卡。预热期分两块：上面是真实蟠桃（团队转入，可以转账），
 * 下面是体验资产（体验蟠桃、体验 USDT，用来召唤和修炼，不能转账）。
 * 有暂扣时在底部直接显示暂扣多少，点进去看每一笔。
 */
export function AssetCard() {
  const { state } = useProduct()
  const balance = state?.balance ?? 0
  const usdt = state?.usdt ?? 0
  const real = state?.realPeach ?? 0
  const locked = lockedTotal(lockedItems(state))
  const valid = balance >= VALID_USER_MIN_PEACH * 100
  return <div className="asset-card">
    {PREHEAT && <>
      <Link href="/me/wallet?mode=transfer" className="asset-real" aria-label="我的资产：蟠桃">
        <Image src="/assets/peach.png" alt="" width={34} height={34} />
        <span className="min-w-0 flex-1"><span className="asset-name">蟠桃</span><span className="asset-note is-on">可转账</span></span>
        <strong className="asset-number">{state ? fmt(real) : '—'}</strong>
        <ChevronRight className="size-4 shrink-0 text-[var(--gold-200)]" aria-hidden />
      </Link>
      <p className="asset-divider"><span>体验资产</span><em>用于召唤与修炼 · 不可转账</em></p>
    </>}
    <div className={`asset-cols ${PREHEAT ? 'is-trial' : ''}`}>
      <Link href="/me/wallet" className="asset-main" aria-label={`我的资产：${PEACH_NAME}`}>
        <p className="asset-name"><Image src="/assets/peach.png" alt="" width={26} height={26} />{PEACH_NAME}</p>
        <p className="asset-number">{state ? fmt(balance) : '—'}</p>
        <p className={`asset-note ${valid ? 'is-on' : ''}`}>{valid ? '有效用户' : `满 ${VALID_USER_MIN_PEACH} 为有效用户`}</p>
      </Link>
      <Link href="/me/wallet" className="asset-main" aria-label={`我的资产：${USDT_NAME}`}>
        <p className="asset-name is-usdt">{USDT_NAME}</p>
        <p className="asset-number">{state ? fmt(usdt) : '—'}</p>
        <p className="asset-note">可用余额</p>
      </Link>
    </div>
    <Link href="/me/locked" className="asset-locked"><span>暂扣中</span><strong>{fmt(locked)}</strong><Image src="/assets/peach.png" alt="蟠桃" width={20} height={20} /><em>查看<ChevronRight className="size-3.5" aria-hidden /></em></Link>
  </div>
}
