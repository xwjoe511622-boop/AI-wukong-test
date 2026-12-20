'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import styles from './app-opening.module.css'

export function AppOpening({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [phase, setPhase] = useState<'playing' | 'leaving' | 'done'>('playing')
  const [muted, setMuted] = useState(true)
  const [needsPlay, setNeedsPlay] = useState(false)
  const [ready, setReady] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const skipRef = useRef<HTMLButtonElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const finishing = useRef(false)
  const invitationEntry = useRef(pathname === '/me/join')
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // 开场动画只给新用户看：这台设备上播过一次（或已经用过网站、有存档）就不再播。
  // 记在 localStorage 里，关掉网站再打开也不重播；同一次访问里刷新、切语言也不会播（sessionStorage 兜底）。
  // 换手机、清了浏览器数据，会被当成新用户再播一次。
  const skipped = useRef(false)
  const [checked, setChecked] = useState(false)
  const sessionChecked = useRef(false)
  useEffect(() => {
    if (sessionChecked.current) return
    sessionChecked.current = true
    try {
      const returning = localStorage.getItem('wukong-opening-seen') || Object.keys(localStorage).some(k => k.startsWith('wukong-official'))
      if (returning || sessionStorage.getItem('wukong-opened') || sessionStorage.getItem('wukong-skip-opening')) { skipped.current = true; setPhase('done') }
      sessionStorage.removeItem('wukong-skip-opening'); sessionStorage.setItem('wukong-opened', '1')
      localStorage.setItem('wukong-opening-seen', '1')
    } catch {}
    setChecked(true)
  }, [])

  const clearWatchdog = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = null
  }, [])

  const finish = useCallback(() => {
    if (finishing.current || skipped.current) return
    finishing.current = true
    clearWatchdog()
    videoRef.current?.pause()
    if (!invitationEntry.current) router.replace('/', { scroll: false })
    setPhase('leaving')
  }, [clearWatchdog, router])

  const armWatchdog = useCallback(() => {
    clearWatchdog()
    timeoutRef.current = setTimeout(finish, 10000)
  }, [clearWatchdog, finish])

  useEffect(() => {
    if (!checked || skipped.current) return
    router.prefetch('/')
    skipRef.current?.focus({ preventScroll: true })
    armWatchdog()
    void videoRef.current?.play().then(() => {
      if (videoRef.current && videoRef.current.videoWidth > 0) {
        setReady(true)
        clearWatchdog()
      }
    }).catch(() => setNeedsPlay(true))
    return clearWatchdog
  }, [checked, armWatchdog, clearWatchdog, router])

  useEffect(() => {
    if (phase === 'done') return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [phase])

  useEffect(() => {
    if (phase !== 'leaving' || (pathname !== '/' && !invitationEntry.current)) return
    const timer = setTimeout(() => setPhase('done'), 450)
    return () => clearTimeout(timer)
  }, [phase, pathname])

  useEffect(() => {
    if (phase !== 'done') return
    const main = contentRef.current?.querySelector('main')
    if (main) {
      main.setAttribute('tabindex', '-1')
      main.focus({ preventScroll: true })
      main.removeAttribute('tabindex')
    }
  }, [phase])

  const leaving = phase === 'leaving' && (pathname === '/' || invitationEntry.current)

  return (
    <>
      {(phase === 'done' || leaving) && (
        <div ref={contentRef} inert={phase !== 'done'}>{children}</div>
      )}
      {/* 等待会话检查完成，避免刷新时浏览器提前下载开场视频。 */}
      {checked && phase !== 'done' && (
        <section
          className={styles.opening}
          data-leaving={leaving}
          aria-label="AI 悟空开场动画"
          onKeyDown={(event) => { if (event.key === 'Escape') finish() }}
        >
          <video
            ref={videoRef}
            className={styles.video}
            src="/videos/app-opening.mp4"
            autoPlay
            muted={muted}
            playsInline
            preload="auto"
            disablePictureInPicture
            aria-label="AI 悟空开场视频"
            onEnded={finish}
            onError={finish}
            onWaiting={armWatchdog}
            onStalled={armWatchdog}
            onTimeUpdate={() => {
              if (videoRef.current && !videoRef.current.paused) clearWatchdog()
            }}
            onPlaying={() => {
              clearWatchdog()
              setReady(true)
              setNeedsPlay(false)
            }}
          />
          <div className={styles.toolbar}>
            <button
              type="button"
              className={styles.control}
              aria-label={muted ? '开启声音' : '关闭声音'}
              aria-pressed={!muted}
              onClick={() => {
                const video = videoRef.current
                if (!video) return
                video.muted = !muted
                setMuted(!muted)
                void video.play().catch(() => setNeedsPlay(true))
              }}
            >{muted ? '开启声音' : '关闭声音'}</button>
            <button ref={skipRef} type="button" className={styles.control} onClick={finish}>跳过</button>
          </div>
          {needsPlay ? (
            <button type="button" className={styles.play} onClick={() => {
              armWatchdog()
              void videoRef.current?.play().catch(finish)
            }}>播放开场</button>
          ) : !ready && <p className={styles.loading} role="status">序章加载中…</p>}
        </section>
      )}
    </>
  )
}
