import { TRIAL_MODE } from '@/lib/game-data'
import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { connection } from 'next/server'
import './globals.css'
import { GameProvider } from '@/lib/game-context'
import { AppShell } from '@/components/app-shell'
import { AppOpening } from '@/components/app-opening'
import { ProductProvider } from '@/components/product-provider'
import { SoundProvider } from '@/lib/sound'
import { WalletGate } from '@/components/wallet-gate'
import { LangProvider } from '@/components/lang-provider'

export const metadata: Metadata = {
  title: 'AI WUKONG · AI悟空数字生命',
  description: 'AI WUKONG · AI 短剧梦工厂：每一只悟空都是一个 AI 演员。召唤、修炼、传承，由一位位召唤者接力训练。',
  generator: 'v0.app',
}

export const viewport: Viewport = {
  themeColor: '#050506',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  userScalable: true,
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  await connection()
  const initialNow = Date.now()

  return (
    <html lang="zh-CN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Noto+Sans+SC:wght@400;500;700&family=Noto+Serif+SC:wght@700;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <LangProvider>
        <SoundProvider>
          <WalletGate>
            <ProductProvider>
              <GameProvider initialNow={initialNow}>
                <AppOpening>
                  <AppShell>{children}</AppShell>
                </AppOpening>
              </GameProvider>
            </ProductProvider>
          </WalletGate>
        </SoundProvider>
        </LangProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
