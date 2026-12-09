'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Lock, Volume2, VolumeX } from 'lucide-react'

/**
 * 逆天行 · 悟空：三界之外的隐藏境界。现在只露面、不开放召唤。
 * 召唤页：一张通栏大卡（黑色剪影 + 发光的眼睛 + 逆向飘起的火星 + 偶尔一闪的真身），信息全是 ？？？。
 * 点大卡：全屏演出（黑屏 → 睁眼 → 即梦视频 + 轰鸣 → 「逆天行 · 悟空 / 三界之外 · 时机未至」），点一下可跳过。
 */
export const NITIAN = {
  name: '逆天行 · 悟空',
  realm: '三界之外',
  quote: '跳出三界外，不在五行中',
  art: '/assets/nitian/nitian.webp',
  /** 抠掉黑底的透明版：剪影、闪现都用它 */
  cut: '/assets/nitian/nitian-cut.webp',
  video: '/assets/nitian/reveal.mp4',
}

// 逆向飘起的火星：位置、大小、速度固定写死，避免每次渲染不一样
const EMBERS = Array.from({ length: 18 }, (_, i) => ({ left: (i * 37 + 11) % 100, size: 2 + (i * 7) % 4, delay: -((i * 0.73) % 6), dur: 4.5 + (i * 1.3) % 4 }))

export function NitianArt({ compact = false }: { compact?: boolean }) {
  return <div className={`nitian-art ${compact ? 'is-compact' : ''}`} aria-hidden>
    <div className="nitian-figure">
      <img src={NITIAN.cut} alt="" className="nitian-silhouette" />
      <img src={NITIAN.cut} alt="" className="nitian-flash" />
      {/* 光晕单独一层在下面，两只眼珠画在最上面，谁也盖不到谁，颜色亮度完全一致 */}
      <span className="nitian-eyes"><span className="nitian-eye-glow" /><span className="nitian-eye-pair"><i className="is-l" /><i className="is-r" /></span></span>
    </div>
    {!compact && <div className="nitian-embers">{EMBERS.map((e, i) => <span key={i} style={{ left: `${e.left}%`, width: e.size, height: e.size, animationDelay: `${e.delay}s`, animationDuration: `${e.dur}s` }} />)}</div>}
  </div>
}

function Glitch({ text, className = '' }: { text: string; className?: string }) {
  return <span className={`nitian-glitch ${className}`} data-text={text}>{text}</span>
}

/** 召唤页最下面的通栏大卡 */
export function NitianCard() {
  const reveal = useNitianReveal()
  return <li>
    <article aria-label={`${NITIAN.name} · ${NITIAN.realm} · 封印中`} className="nitian-card">
      <button type="button" className="nitian-stage" onClick={reveal.open} aria-label="窥探天机：播放逆天行 · 悟空的现世演出（有声音）">
        <NitianArt />
        <span className="nitian-badge">三界之外 · ∞</span>
        <span className="nitian-hint">轻触 · 窥探天机</span>
      </button>
      <div className="nitian-hud">
        <p className="nitian-title"><Glitch text={NITIAN.name} /></p>
        <p className="nitian-realm">境界：{NITIAN.realm}</p>
        <p className="nitian-quote">{NITIAN.quote}</p>
        <dl className="nitian-facts">
          <div><dt>召唤条件</dt><dd>？？？</dd></div>
          <div><dt>修炼周期</dt><dd>？？？</dd></div>
          <div><dt>修炼加成</dt><dd>？？？</dd></div>
        </dl>
        <p className="nitian-state"><span className="nitian-pulse" aria-hidden />封印中 · 尚未现世</p>
        <button type="button" disabled className="nitian-locked"><Lock className="size-4" aria-hidden />天机不可泄露</button>
      </div>
    </article>
    {reveal.node}
  </li>
}

/** 悟空百科「七重境界」那一章最后的彩蛋：大半被涂黑的记载 */
export function NitianLore() {
  const reveal = useNitianReveal()
  return <div className="nitian-lore">
    <button type="button" className="nitian-lore-art" onClick={reveal.open} aria-label="窥探天机：播放逆天行 · 悟空的现世演出（有声音）"><NitianArt compact /></button>
    <div className="min-w-0">
      <p className="text-[11px] tracking-[0.3em] text-[#ff7a5c]">三界之外</p>
      <p className="mt-1 font-display text-lg text-[#ffd9a0]"><Glitch text={NITIAN.name} /></p>
      <p className="mt-1 text-[12px] text-[#c9a27a]">境界：{NITIAN.realm} · {NITIAN.quote}</p>
      <p className="nitian-redacted mt-3">
        相传<span>████</span>之后，<span>██████</span>逆天而行，<span>████████</span>封印<span>███</span>五百年。<span>██████████</span>，<span>████</span>三界<span>██████</span>。
      </p>
      <p className="mt-2 text-[11px] text-[#8a6f5a]">—— 此条记载已被天庭封存</p>
    </div>
    {reveal.node}
  </div>
}

/** 全屏现世演出。open 必须在点击里同步调用，这样视频可以带声音播放 */
export function useNitianReveal() {
  const video = useRef<HTMLVideoElement>(null)
  const [phase, setPhase] = useState<'idle' | 'play' | 'end'>('idle')
  const [muted, setMuted] = useState(false)
  const [mounted, setMounted] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => { setMounted(true); return () => { if (timer.current) clearTimeout(timer.current) } }, [])
  useEffect(() => {
    if (phase === 'idle') return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [phase])

  const close = () => {
    if (timer.current) clearTimeout(timer.current)
    const v = video.current
    if (v) { v.pause(); try { v.currentTime = 0 } catch {} }
    setPhase('idle')
  }
  const end = () => {
    setPhase('end')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(close, 2600)
  }
  const open = () => {
    const v = video.current
    if (!v) return
    setPhase('play')
    try { navigator.vibrate?.([80, 60, 160]) } catch {}
    v.muted = muted
    try { v.currentTime = 0 } catch {}
    v.play().catch(() => { v.muted = true; setMuted(true); v.play().catch(end) })
  }
  const skip = () => { if (phase === 'play') end(); else if (phase === 'end') close() }

  const node = mounted ? createPortal(<div className={`nitian-reveal is-${phase}`} role="dialog" aria-modal={phase !== 'idle'} aria-hidden={phase === 'idle'} aria-label={`${NITIAN.name} 现世演出`} onClick={skip}>
    <video ref={video} src={NITIAN.video} playsInline preload="metadata" onEnded={end} className="nitian-video" />
    <div className="nitian-endcard" aria-live="polite">
      {phase === 'end' && <>
        <p className="nitian-end-title"><Glitch text={NITIAN.name} /></p>
        <p className="nitian-end-sub">{NITIAN.realm} · 时机未至</p>
      </>}
    </div>
    {phase !== 'idle' && <>
      <button type="button" className="nitian-mute" aria-label={muted ? '打开声音' : '关闭声音'} onClick={e => { e.stopPropagation(); const v = video.current; const next = !muted; setMuted(next); if (v) v.muted = next }}>
        {muted ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
      </button>
      <span className="nitian-skip">点击跳过</span>
    </>}
  </div>, document.body) : null

  return { open, node }
}
