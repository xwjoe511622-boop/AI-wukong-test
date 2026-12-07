'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Lock, X } from 'lucide-react'
import { money } from '@/lib/cultivation-preview'
import { LEVELS, PREHEAT, PEACH_ICON } from '@/lib/game-data'
import { DEFAULT_AVATAR } from './avatar'

type Level = (typeof LEVELS)[number]
export type PosterRecord = { usdtTotal: number; usdtToday: number; peachTotal: number; peachToday: number; handed: number }

/**
 * 战绩海报：每个境界一种样式（立绘 + 仙境 + 主色）。
 * 召唤过哪个境界，就解锁哪个境界的样式；没召唤过的只显示锁。第一重境界默认解锁。
 * 默认打开已解锁里最高的那一张，左右滑动或点缩略图切换。
 */
export function RecordPoster({ name, avatar, record, reached, onClose }: { name: string; avatar?: string; record: PosterRecord; reached: string[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const styles = useMemo(() => LEVELS.filter(l => l.isOpen), [])
  const unlocked = useMemo(() => styles.map((l, i) => i === 0 || reached.includes(l.id)), [styles, reached])
  const [index, setIndex] = useState(() => Math.max(0, unlocked.lastIndexOf(true)))
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [tip, setTip] = useState('')
  const [saving, setSaving] = useState(false)
  const touch = useRef<number | null>(null)
  const level = styles[index]
  const url = urls[level.id]

  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  useEffect(() => {
    if (urls[level.id]) return
    let alive = true
    drawPoster({ name, avatar, record, level }).then(blob => { if (alive) setUrls(u => ({ ...u, [level.id]: URL.createObjectURL(blob) })) }).catch(() => {})
    return () => { alive = false }
  }, [level, name, avatar, record, urls])
  useEffect(() => () => { Object.values(urls).forEach(u => URL.revokeObjectURL(u)) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (step: number) => {
    // 只在已解锁的样式里切换
    for (let k = 1; k <= styles.length; k++) {
      const i = (index + step * k + styles.length * k) % styles.length
      if (unlocked[i]) { setIndex(i); setTip(''); return }
    }
  }
  const pick = (i: number) => {
    if (unlocked[i]) { setIndex(i); setTip('') }
    else setTip(`召唤过「${styles[i].name}」后解锁这款海报。`)
  }

  const save = async () => {
    if (!url || saving) return
    setSaving(true); setTip('')
    try {
      const blob = await (await fetch(url)).blob()
      const fileName = `AI悟空-${level.name}-战绩.png`
      const file = new File([blob], fileName, { type: 'image/png' })
      // 手机：弹出系统分享面板，可以「存储图像」或直接发给好友
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'AI 悟空 · 我的战绩' }); return }
        catch (e) { if ((e as Error)?.name === 'AbortError') return }
      }
      // 电脑或安卓浏览器：直接下载
      const a = document.createElement('a'); a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove()
      setTip('如果没有开始下载（部分钱包内置浏览器不支持），请长按上方海报保存，或直接截屏。')
    } finally { setSaving(false) }
  }

  return <dialog ref={ref} aria-label="战绩海报" onCancel={onClose} className="cultivation-dialog record-poster-dialog">
    <button type="button" onClick={onClose} aria-label="关闭" className="wallet-sheet-close"><X className="size-4" aria-hidden /></button>
    <h2 className="font-display text-base text-[var(--gold-100)]">战绩海报</h2>
    <p className="mt-1 text-[12px] text-[var(--profile-muted)]">左右滑动换样式，召唤到更高境界解锁更多海报。</p>
    <div className="poster-stage mt-3" onTouchStart={e => { touch.current = e.touches[0].clientX }} onTouchEnd={e => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1) }}>
      {url ? <img src={url} alt={`我的 AI 悟空战绩海报 · ${level.name}`} className="block w-full" /> : <p role="status" className="py-24 text-center text-xs text-[var(--profile-muted)]">海报生成中…</p>}
      {unlocked.filter(Boolean).length > 1 && <>
        <button type="button" aria-label="上一款" className="poster-arrow is-left" onClick={() => go(-1)}><ChevronLeft className="size-5" aria-hidden /></button>
        <button type="button" aria-label="下一款" className="poster-arrow is-right" onClick={() => go(1)}><ChevronRight className="size-5" aria-hidden /></button>
      </>}
    </div>
    <div role="listbox" aria-label="海报样式" className="poster-thumbs mt-3">
      {styles.map((l, i) => <button key={l.id} type="button" role="option" aria-selected={i === index} aria-label={unlocked[i] ? l.name : `${l.name}（未解锁）`} className={`poster-thumb ${i === index ? 'is-on' : ''} ${unlocked[i] ? '' : 'is-locked'}`} style={{ ['--accent' as string]: l.accent }} onClick={() => pick(i)}>
        <img src={l.realmCover} alt="" aria-hidden /><img src={l.characterImage} alt="" aria-hidden className="poster-thumb-hero" />
        {!unlocked[i] && <Lock className="poster-thumb-lock size-4" aria-hidden />}
        <span>{l.name}</span>
      </button>)}
    </div>
    {tip && <p role="status" className="mt-2 text-[12px] leading-5 text-[#f0c27a]">{tip}</p>}
    <button type="button" disabled={!url || saving} onClick={save} className="btn-gold mt-3 flex w-full items-center justify-center gap-1.5 text-sm"><Download className="size-4" aria-hidden />{saving ? '准备中…' : '保存海报'}</button>
    <p className="mt-2 text-center text-[11px] text-[var(--profile-muted)]">也可以长按海报图片保存。</p>
  </dialog>
}

const load = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => { const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => resolve(img); img.onerror = reject; img.src = src })

const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})` }

async function drawPoster({ name, avatar, record, level }: { name: string; avatar?: string; record: PosterRecord; level: Level }): Promise<Blob> {
  const W = 1080, H = 1920
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!
  const serif = '"Noto Serif SC", "Noto Serif CJK SC", "Songti SC", serif'
  const accent = level.accent || '#e6b45c'
  const [bg, hero, logo] = await Promise.all([load(level.realmCover), load(level.characterImage), load('/assets/ai-wukong-logo.png'), load(PEACH_ICON).catch(() => null)])
  // 背景：这一境界的仙境，铺满压暗
  const s = Math.max(W / bg.width, H / bg.height)
  g.drawImage(bg, (W - bg.width * s) / 2, (H - bg.height * s) / 2, bg.width * s, bg.height * s)
  const grad = g.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, 'rgba(10,7,3,.55)'); grad.addColorStop(.45, 'rgba(10,7,3,.3)'); grad.addColorStop(.7, 'rgba(10,7,3,.85)'); grad.addColorStop(1, 'rgba(8,5,2,.97)')
  g.fillStyle = grad; g.fillRect(0, 0, W, H)
  // 主色光晕
  const glow = g.createRadialGradient(W / 2, 820, 60, W / 2, 820, 620)
  glow.addColorStop(0, rgba(accent, .45)); glow.addColorStop(1, rgba(accent, 0))
  g.fillStyle = glow; g.fillRect(0, 200, W, 1200)
  // 立绘
  const hh = 980, hw = Math.min(W * 1.05, hero.width * hh / hero.height), hh2 = hero.height * hw / hero.width
  g.save(); g.shadowColor = rgba(accent, .8); g.shadowBlur = 60; g.drawImage(hero, (W - hw) / 2, 330 + (hh - hh2), hw, hh2); g.restore()
  // Logo
  const lw = 620, lh = logo.height * lw / logo.width
  g.drawImage(logo, (W - lw) / 2, 70, lw, lh)
  // 境界名牌
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillStyle = 'rgba(15,10,4,.72)'; roundRect(g, W / 2 - 230, 1095, 460, 84, 42); g.fill(); g.lineWidth = 3; g.strokeStyle = rgba(accent, .9); g.stroke()
  g.fillStyle = '#fbe3a8'; g.font = `700 44px ${serif}`; g.fillText(`${level.realm} · ${level.name}`, W / 2, 1138)
  g.textAlign = 'left'
  // 头像 + 名字（海报上不放 UID）
  const ay = 1250
  g.save(); g.beginPath(); g.arc(150, ay, 56, 0, Math.PI * 2); g.closePath(); g.fillStyle = '#2a1d08'; g.fill(); g.lineWidth = 5; g.strokeStyle = accent; g.stroke(); g.clip()
  try { const a = await load(avatar || DEFAULT_AVATAR); g.drawImage(a, 94, ay - 56, 112, 112) } catch {}
  g.restore()
  g.fillStyle = '#fbe3a8'; g.font = `700 50px ${serif}`; g.fillText(name, 230, ay)
  if (PREHEAT) { g.fillStyle = 'rgba(95,200,180,.18)'; roundRect(g, W - 230, ay - 30, 160, 60, 30); g.fill(); g.fillStyle = '#8fe3d2'; g.font = `600 30px ${serif}`; g.textAlign = 'center'; g.fillText('体验战绩', W - 150, ay); g.textAlign = 'left' }
  // 两块战绩
  const box = (x: number, title: string, total: string, today: string) => {
    g.fillStyle = 'rgba(30,21,9,.86)'; roundRect(g, x, 1345, 450, 330, 28); g.fill(); g.lineWidth = 3; g.strokeStyle = rgba(accent, .8); g.stroke()
    g.textAlign = 'center'; g.fillStyle = '#d6c29a'; g.font = `600 34px ${serif}`; g.fillText(title, x + 225, 1400)
    g.fillStyle = '#ffe39a'; g.font = `800 76px ${serif}`; g.fillText(total, x + 225, 1495)
    g.fillStyle = '#c9b48a'; g.font = `30px ${serif}`; g.fillText('USDT', x + 225, 1560)
    g.fillStyle = '#9fe0b0'; g.font = `600 32px ${serif}`; g.fillText(`今日已赚 ${today}`, x + 225, 1625); g.textAlign = 'left'
  }
  const fmt = (v: number) => `${v > 0 ? '+' : ''}${money(v)}`
  box(70, '召唤总盈利', fmt(record.usdtTotal), fmt(record.usdtToday))
  box(560, '部族总奖励', fmt(record.peachTotal), fmt(record.peachToday))
  // 底部
  g.textAlign = 'center'; g.fillStyle = '#f3dca8'; g.font = `700 50px ${serif}`; g.fillText('迈向 AGI，从召唤一只悟空开始', W / 2, 1772)
  g.fillStyle = '#a8977a'; g.font = `28px ${serif}`; g.fillText(`已传承 ${record.handed} 只悟空 · AI 悟空`, W / 2, 1842)
  return new Promise((resolve, reject) => c.toBlob(b => b ? resolve(b) : reject(new Error('toBlob')), 'image/png'))
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath()
}
