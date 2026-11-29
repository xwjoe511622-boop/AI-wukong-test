'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { POKES, type MonkeySay } from '@/lib/home-voice'
import { useLang } from './lang-provider'
import { StoneMonkey } from './stone-monkey'
import styles from './home-hero.module.css'

/**
 * 首页顶部：背景视频露出最下面那块裂开的石头，小石猴蹲在右边，替召唤者盯着今天的事。
 * 他说的话在左边的气泡里，点一下直接去办；点他本人，他回一句闲话。
 */
export function HomeHero({ says, onConnect }: { says: MonkeySay[]; onConnect: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  useEffect(() => { void videoRef.current?.play().catch(() => {}) }, [])
  const { lang } = useLang()
  const pick = (line: [string, string]) => line[lang === 'en' ? 1 : 0]
  const [index, setIndex] = useState(0)
  const [poke, setPoke] = useState<{ n: number; at: number } | null>(null)
  const [shown, setShown] = useState(0)
  const current = says[index % Math.max(1, says.length)]
  const key = says.map(s => s.line[0]).join('|')
  // 要说的事变了，从最要紧的那句重新说起
  useEffect(() => { setIndex(0) }, [key])
  // 有好几件事：隔一会儿换下一句
  useEffect(() => {
    if (says.length < 2 || poke) return
    const id = setTimeout(() => setIndex(i => (i + 1) % says.length), 7000)
    return () => clearTimeout(id)
  }, [index, says.length, poke])
  // 被点了说一句闲话，过一会儿回到正事
  useEffect(() => { if (!poke) return; const id = setTimeout(() => setPoke(null), 2000); return () => clearTimeout(id) }, [poke])
  const text = poke ? pick(POKES[Math.min(POKES.length - 1, poke.n)]) : current ? pick(current.line) : ''
  // 字一个个出来，像他正在说
  useEffect(() => {
    setShown(0)
    if (!text) return
    const id = setInterval(() => setShown(n => { if (n >= text.length) { clearInterval(id); return n } return n + 1 }), lang === 'en' ? 22 : 45)
    return () => clearInterval(id)
  }, [text, lang])
  const talking = !!text && shown < text.length
  const onPoke = () => setPoke(p => ({ n: p && Date.now() - p.at < 2500 ? Math.min(POKES.length - 1, p.n + 1) : Math.floor(Math.random() * 2), at: Date.now() }))
  const body = <><span>{text.slice(0, shown)}</span>{!poke && (current?.href || current?.connect) && shown >= text.length && <ChevronRight className={styles.go} aria-hidden />}</>
  return (
    <div className={styles.hero}>
      <video ref={videoRef} className={styles.video} src="/videos/wukong-background.mp4" poster="/videos/wukong-poster.jpg" autoPlay muted loop playsInline preload="auto" disablePictureInPicture controls={false} aria-hidden="true" />
      <div className={styles.fade} />
      <div className={styles.monkey}><StoneMonkey mood={poke ? 'calm' : current?.mood ?? 'calm'} talking={talking} onPoke={onPoke} /></div>
      {text && <div className={styles.say} data-no-i18n aria-live="polite">
        {!poke && current?.href ? <Link href={current.href} className={styles.bubble} aria-label={text}>{body}</Link>
          : !poke && current?.connect ? <button type="button" className={styles.bubble} onClick={onConnect} aria-label={text}>{body}</button>
          : <p className={styles.bubble}>{body}</p>}
      </div>}
    </div>
  )
}
