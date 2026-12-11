'use client'

import { usePathname } from 'next/navigation'
import { BottomNav } from './bottom-nav'
import { useGame } from '@/lib/game-context'
import { NoticeBell } from './notifications'
import { MatchBanner } from './summon-matching'
import Link from 'next/link'
import { SupportIcon } from './support-icon'
import { ConnectCard, WalletButton, useWallet } from './wallet-gate'
import { LangSwitch } from './lang-provider'

import { BonusDialog } from './account-notices'
export function AppShell({ children }: { children: React.ReactNode }) {
  const { loading, error, retry } = useGame()
  const pathname = usePathname()
  const wallet = useWallet()
  const connected = !!wallet.session
  // 洞府和「我的」要看账户：没连接钱包时显示连接卡片。百科、公告、客服、关于不用连接也能看
  const OPEN_PAGES = ['/me/encyclopedia', '/me/announcements', '/me/support', '/me/about']
  const needsWallet = !connected && (pathname === '/house' || pathname.startsWith('/house/') || pathname === '/me' || (pathname.startsWith('/me/') && !OPEN_PAGES.some(p => pathname === p || pathname.startsWith(p + '/'))))

  if (pathname === '/') return (
    <div className="relative isolate min-h-dvh">
      <BonusDialog />
      <MatchBanner />
      {/* 首页左上角：最左边是客服入口；没连接钱包时后面跟「连接钱包」，连接后是通知铃铛。其他页面不显示 */}
      <div className="home-tools"><Link href="/me/support" aria-label="客服中心" title="客服中心" className="notice-bell support-icon"><SupportIcon className="size-[21px]" /></Link>{connected ? <NoticeBell /> : <WalletButton />}<LangSwitch /></div>
      <main>{children}</main>
      <BottomNav />
    </div>
  )

  const isCultivationPreview = pathname === '/house' || pathname.startsWith('/house/') || pathname === '/world' || pathname.startsWith('/world/')
  return (
    <div className="app-plain relative isolate min-h-dvh">
      <BonusDialog />
      <MatchBanner />
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
        <main className="flex-1 px-4 pb-40 pt-4">
          {needsWallet ? <ConnectCard links={pathname === '/me'} title={pathname.startsWith('/house') ? '连接钱包，进入你的洞府' : undefined} note={pathname.startsWith('/house') ? '连接后可以看到你的悟空，并每天为它修炼。' : undefined} /> : isCultivationPreview ? children : error ? (
            <div role="alert" className="panel rounded-2xl p-6 text-center">
              <h1 className="font-display text-lg text-gold">连接中断</h1>
              <p className="my-4 text-sm leading-relaxed">{error}</p>
              <button onClick={retry} className="btn-gold rounded-lg px-6 py-2">重新连接</button>
            </div>
          ) : loading ? (
            <div role="status" className="panel rounded-2xl p-8 text-center text-sm">正在读取…</div>
          ) : children}
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
