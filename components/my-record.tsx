'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Download, Share2, X } from 'lucide-react'
import { netProfit, money } from '@/lib/cultivation-preview'
import { rankingPeriod } from '@/lib/ranking'
import { PREHEAT, PEACH_ICON } from '@/lib/game-data'
import { uidOf } from '@/lib/wallet'
import { useProduct } from './product-provider'
import { PeachValue, UsdtValue } from './peach-value'

/** 我的战绩：赚取的 USDT（自己召唤的修炼盈利）和赚取的蟠桃（同行奖励 + 部族奖励），各看今日与累计 */
export function useRecord() {
  const { state, now } = useProduct()
  const todayStart = rankingPeriod(now, false).from
  const history = state?.history ?? []
  const rewards = state?.rewards ?? []
  const usdtTotal = history.reduce((sum, c) => sum + netProfit(c), 0)
  const usdtToday = history.filter(c => (c.claimedAt ?? c.finishedAt ?? 0) >= todayStart).reduce((sum, c) => sum + netProfit(c), 0)
  const peachTotal = rewards.reduce((sum, r) => sum + r.amountCents, 0)
  const peachToday = rewards.filter(r => Date.parse(r.createdAt) >= todayStart).reduce((sum, r) => sum + r.amountCents, 0)
  const pending = (state?.pendingRewards ?? []).reduce((sum, r) => sum + r.amountCents, 0)
  return { usdtTotal, usdtToday, peachTotal, peachToday, pending, handed: history.length }
}

export function MyRecord() {
  const { state, playerId } = useProductWithPlayer()
  const r = useRecord()
  const [poster, setPoster] = useState(false)
  if (!state) return null
  return <section aria-labelledby="me-record">
    <div className="mb-2 flex items-center justify-between">
      <h2 id="me-record" className="profile-heading">我的战绩{PREHEAT && <span className="record-tag">体验</span>}</h2>
      <button type="button" className="profile-inline-link inline-flex items-center gap-1" onClick={() => setPoster(true)}><Share2 className="size-3.5" aria-hidden />生成战绩海报</button>
    </div>
    <div className="record-card">
      <Link href="/house/history" className="record-half" aria-label="赚取 USDT，查看传承历史">
        <p className="record-label">赚取 USDT<ChevronRight className="size-3.5" aria-hidden /></p>
        <p className="record-today">今日 <UsdtValue cents={r.usdtToday} size="xs" sign={r.usdtToday > 0 ? '+' : undefined} /></p>
        <p className="record-total"><UsdtValue cents={r.usdtTotal} size="lg" sign={r.usdtTotal > 0 ? '+' : undefined} /></p>
        <p className="record-foot">累计 · 召唤盈利</p>
      </Link>
      <Link href="/me/rewards" className="record-half" aria-label="赚取蟠桃，查看奖励明细">
        <p className="record-label">赚取蟠桃<ChevronRight className="size-3.5" aria-hidden /></p>
        <p className="record-today">今日 <PeachValue cents={r.peachToday} size="xs" sign={r.peachToday > 0 ? '+' : undefined} /></p>
        <p className="record-total"><PeachValue cents={r.peachTotal} size="lg" sign={r.peachTotal > 0 ? '+' : undefined} /></p>
        <p className="record-foot">{r.pending > 0 ? <>部族奖励 {money(r.pending)} 待结算 · 18:00 到账</> : '累计 · 同行 + 部族奖励'}</p>
      </Link>
    </div>
    {poster && <RecordPoster name={state.nickname || '悟空召唤者'} uid={playerId ? uidOf(playerId) : ''} avatar={state.avatar} record={r} onClose={() => setPoster(false)} />}
  </section>
}

function useProductWithPlayer() {
  const { state } = useProduct()
  return { state, playerId: state?.playerId }
}

/** 战绩海报：在画布上画一张竖版图，长按保存或点下载 */
function RecordPoster({ name, uid, avatar, record, onClose }: { name: string; uid: string; avatar?: string; record: ReturnType<typeof useRecord>; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [url, setUrl] = useState('')
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  useEffect(() => {
    let alive = true
    drawPoster({ name, uid, avatar, record }).then(u => { if (alive) setUrl(u) }).catch(() => {})
    return () => { alive = false }
  }, [name, uid, avatar, record])
  return <dialog ref={ref} aria-label="战绩海报" onCancel={onClose} className="cultivation-dialog record-poster-dialog">
    <button type="button" onClick={onClose} aria-label="关闭" className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    <h2 className="font-display text-base text-[var(--gold-100)]">战绩海报</h2>
    <p className="mt-1 text-[12px] text-[var(--profile-muted)]">长按图片保存，或点下面的按钮下载。</p>
    <div className="mt-3 overflow-hidden rounded-xl border border-[var(--profile-border)]">{url ? <img src={url} alt="我的 AI 悟空战绩海报" className="block w-full" /> : <p role="status" className="py-24 text-center text-xs text-[var(--profile-muted)]">正在生成…</p>}</div>
    {url && <a href={url} download="AI悟空-我的战绩.png" className="btn-gold mt-4 flex w-full items-center justify-center gap-1.5 text-sm"><Download className="size-4" aria-hidden />下载海报</a>}
  </dialog>
}

const load = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => { const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => resolve(img); img.onerror = reject; img.src = src })

async function drawPoster({ name, uid, avatar, record }: { name: string; uid: string; avatar?: string; record: ReturnType<typeof useRecord> }) {
  const W = 1080, H = 1920
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!
  const serif = '"Noto Serif SC", "Noto Serif CJK SC", "Songti SC", serif'
  const [bg, hero, logo, peach] = await Promise.all([load('/assets/wukong-world-daylight.png'), load('/assets/characters/great_sage.png'), load('/assets/ai-wukong-logo.png'), load(PEACH_ICON)])
  // 背景：仙境图铺满，压暗
  const s = Math.max(W / bg.width, H / bg.height)
  g.drawImage(bg, (W - bg.width * s) / 2, (H - bg.height * s) / 2, bg.width * s, bg.height * s)
  const grad = g.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, 'rgba(10,7,3,.55)'); grad.addColorStop(.45, 'rgba(10,7,3,.35)'); grad.addColorStop(.7, 'rgba(10,7,3,.85)'); grad.addColorStop(1, 'rgba(8,5,2,.97)')
  g.fillStyle = grad; g.fillRect(0, 0, W, H)
  // 大圣立绘
  const hh = 980, hw = hero.width * hh / hero.height
  g.save(); g.shadowColor = 'rgba(255,200,100,.7)'; g.shadowBlur = 60; g.drawImage(hero, (W - hw) / 2, 330, hw, hh); g.restore()
  // Logo
  const lw = 620, lh = logo.height * lw / logo.width
  g.drawImage(logo, (W - lw) / 2, 70, lw, lh)
  // 头像 + 名字 + UID
  const ay = 1220
  g.save(); g.beginPath(); g.arc(150, ay, 62, 0, Math.PI * 2); g.closePath(); g.fillStyle = '#2a1d08'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#e6b45c'; g.stroke(); g.clip()
  if (avatar) { try { const a = await load(avatar); g.drawImage(a, 88, ay - 62, 124, 124) } catch {} } else { g.drawImage(peach, 98, ay - 52, 104, 104) }
  g.restore()
  g.fillStyle = '#fbe3a8'; g.font = `700 54px ${serif}`; g.textBaseline = 'middle'; g.fillText(name, 240, ay - 22)
  g.fillStyle = '#c9b48a'; g.font = '32px monospace'; g.fillText(`UID ${uid}`, 240, ay + 36)
  if (PREHEAT) { g.fillStyle = 'rgba(95,200,180,.18)'; roundRect(g, W - 230, ay - 30, 160, 60, 30); g.fill(); g.fillStyle = '#8fe3d2'; g.font = `600 30px ${serif}`; g.textAlign = 'center'; g.fillText('体验战绩', W - 150, ay); g.textAlign = 'left' }
  // 两块战绩
  const box = (x: number, title: string, total: string, today: string, unit: string) => {
    g.fillStyle = 'rgba(30,21,9,.86)'; roundRect(g, x, 1340, 450, 330, 28); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(230,180,92,.75)'; g.stroke()
    g.textAlign = 'center'; g.fillStyle = '#d6c29a'; g.font = `600 34px ${serif}`; g.fillText(title, x + 225, 1395)
    g.fillStyle = '#ffe39a'; g.font = `800 76px ${serif}`; g.fillText(total, x + 225, 1490)
    g.fillStyle = '#c9b48a'; g.font = `30px ${serif}`; g.fillText(unit, x + 225, 1555)
    g.fillStyle = '#9fe0b0'; g.font = `600 32px ${serif}`; g.fillText(`今日 ${today}`, x + 225, 1620); g.textAlign = 'left'
  }
  const fmt = (v: number) => `${v > 0 ? '+' : ''}${money(v)}`
  box(70, '赚取 USDT', fmt(record.usdtTotal), fmt(record.usdtToday), '累计 USDT')
  box(560, '赚取蟠桃', fmt(record.peachTotal), fmt(record.peachToday), '累计蟠桃')
  // 底部 slogan
  g.textAlign = 'center'; g.fillStyle = '#f3dca8'; g.font = `700 50px ${serif}`; g.fillText('迈向 AGI，从召唤一只悟空开始', W / 2, 1770)
  g.fillStyle = '#a8977a'; g.font = `28px ${serif}`; g.fillText(`已传承 ${record.handed} 只悟空 · AI 悟空`, W / 2, 1840)
  return c.toDataURL('image/png')
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath()
}
