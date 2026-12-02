'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { LockKeyhole, VolumeX } from 'lucide-react'
import { useSound } from '@/lib/sound'
import { onCharge } from '@/lib/charge'
import { RULES } from '@/lib/cultivation-preview'
import type { Stage } from '@/lib/game-data'

/**
 * 修炼之境的画面。active = 今天已经修炼：画面循环播放、灵气上升；
 * 还没修炼时画面静止、压暗，像在等你运功。刚修炼的那一刻金光一闪。
 * 画面是动图、原声是单独的音频：跟着站内的声音开关走。浏览器不允许自动出声时先只放画面，并提示点一下开启声音。
 */
export function CultivationVideo({ stage, locked, empty, active = true, idleText }: { stage: Stage; locked: boolean; empty: boolean; active?: boolean; idleText?: string }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [flash, setFlash] = useState(0)
  // 浏览器拦下了带声音的自动播放：先静音播，等用户点一下
  const [blocked, setBlocked] = useState(false)
  const { muted: siteMuted } = useSound()
  const wasActive = useRef(active)
  useEffect(() => {
    if (active && !wasActive.current) setFlash(n => n + 1)
    wasActive.current = active
  }, [active])
  // 按住运功时：画面跟着蓄力——越按越亮、光圈越收越紧、微微震动；松手泄掉，按满炸开
  const stageRef = useRef<HTMLDivElement>(null)
  const [burst, setBurst] = useState(0)
  useEffect(() => {
    const el = stageRef.current
    if (!el || locked) return
    let level = 0, raf = 0
    const set = (v: number) => { level = v; el.style.setProperty('--charge', v.toFixed(3)); el.classList.toggle('is-charging', v > 0) }
    const drain = () => { set(Math.max(0, level - .09)); if (level > 0) raf = requestAnimationFrame(drain) }
    const off = onCharge(signal => {
      cancelAnimationFrame(raf)
      if (signal === 'done') { set(0); setBurst(n => n + 1) }
      else if (signal === 'cancel') drain()
      // 缓入：一开始几乎看不出，越到后面聚得越猛
      else set(signal * signal * .55 + signal * .45)
    })
    return () => { off(); cancelAnimationFrame(raf); set(0) }
  }, [locked])
  const rule = RULES[stage]
  const poster = rule.cultivationPoster
  // 画面是会动的图片（不是视频：钱包的内置浏览器一见视频就强制全屏）。减少动态效果的设置下只放静止画面
  const [still, setStill] = useState(false)
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setStill(preference.matches)
    sync()
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [])
  useEffect(() => { setLoaded(false); setFailed(false) }, [stage])
  const moving = !locked && active && !still
  // 原声单独循环播放，跟着站内声音开关走
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    let disposed = false
    const resume = () => {
      if (!moving || siteMuted || document.hidden) { audio.pause(); if (!moving) { try { audio.currentTime = 0 } catch {} } if (!disposed) setBlocked(false); return }
      if (!audio.paused) return
      audio.volume = 0.7
      // 不允许自动出声：先只放画面，下一次点击页面时再试
      void audio.play().then(() => { if (!disposed) setBlocked(false) }).catch(() => { if (!disposed) setBlocked(true) })
    }
    document.addEventListener('visibilitychange', resume)
    document.addEventListener('pointerdown', resume)
    document.addEventListener('click', resume)
    document.addEventListener('keydown', resume)
    resume()
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', resume)
      document.removeEventListener('pointerdown', resume)
      document.removeEventListener('click', resume)
      document.removeEventListener('keydown', resume)
      audio.pause()
    }
  }, [stage, moving, siteMuted])
  return <div ref={stageRef} className={`cultivation-stage ${locked ? '' : active ? 'is-active' : 'is-idle'}`}>
    <Image src={poster} alt={`${rule.name}的${rule.realm}修炼之境`} fill priority sizes="(max-width:480px) 100vw, 448px" className={`object-cover ${locked ? 'brightness-[.3] grayscale' : ''}`} />
    {moving && !failed && <img key={rule.cultivationVideo} src={rule.cultivationVideo} alt="" aria-hidden decoding="async" draggable={false} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} className={`pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-300 motion-reduce:transition-none ${loaded ? 'opacity-100' : 'opacity-0'}`} />}
    {!locked && <audio ref={audioRef} src={rule.cultivationSound} loop preload={moving ? 'auto' : 'none'} aria-hidden tabIndex={-1} />}
    {locked ? <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
      <LockKeyhole className="mb-1 size-6 text-stone-300" />
      <h3 className="font-display text-base font-bold text-amber-100">{empty ? '洞府尚无悟空' : `暂无${rule.name}`}</h3>
      <p className="max-w-64 text-xs leading-relaxed text-stone-300">召唤成功后，即可开启{empty ? '对应悟空' : rule.realm}修炼之境。</p>
      <Link className="cultivation-secondary mt-1 !min-h-9 !px-4" href={empty ? '/world' : `/world?stage=${stage}`}>{empty ? '前往召唤' : `前往${rule.realm}`}</Link>
    </div> : <>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent" />
      {active && <div className="stage-aura" aria-hidden>{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${6 + (i * 37) % 88}%`, animationDelay: `${(i * 0.53) % 4.2}s`, animationDuration: `${3.6 + (i % 4) * 0.7}s` }} />)}</div>}
      <div className="stage-charge" aria-hidden><span className="stage-charge-glow" /><span className="stage-charge-ring" /><span className="stage-charge-ring is-inner" />{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--a': `${i * 30 + (i % 3) * 7}deg`, '--d': `${0.82 + (i % 4) * 0.09}` } as CSSProperties} />)}</div>
      {burst > 0 && <div key={`b${burst}`} className="stage-burst" aria-hidden />}
      {flash > 0 && <div key={flash} className="stage-flash" aria-hidden />}
      {moving && blocked && !siteMuted && <span className="stage-sound"><VolumeX className="size-3.5" aria-hidden />点一下开启声音</span>}
      {!active && <p className="stage-idle">{idleText ?? '今日尚未修炼 · 静候运功'}</p>}
      <span className="absolute bottom-3 left-3 font-display text-xs tracking-wide text-amber-100/90">{rule.realm} · 修炼之境</span>

    </>}
  </div>
}
