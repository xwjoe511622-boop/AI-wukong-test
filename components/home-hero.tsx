'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { POKED_TOO_MUCH, POKES, chatterLines, type MonkeySay } from '@/lib/home-voice'
import { useLang } from './lang-provider'
import { StoneMonkey } from './stone-monkey'
import styles from './home-hero.module.css'

/**
 * 首页顶部：背景视频露出最下面那块裂开的石头，小石猴蹲在右边，替召唤者盯着今天的事。
 * 他说的话在左边的气泡里，点一下直接去办；点他本人，他回一句闲话。
 */
/** 一袋话：随机抽，抽完一轮再重新洗，不会连着重复 */
function useBag<T>() {
  const bag = useRef<T[]>([])
  return (all: T[]) => {
    if (!bag.current.length) bag.current = [...all].sort(() => Math.random() - .5)
    return bag.current.pop() ?? all[0]
  }
}
type Line = [string, string]

export function HomeHero({ says, hour, onConnect }: { says: MonkeySay[]; hour: number; onConnect: () => void }) {
  const { lang } = useLang()
  const pick = (line: Line) => line[lang === 'en' ? 1 : 0]
  const [index, setIndex] = useState(0)
  // 插进来的一句话：被点时的回话，或者他自己突然冒出来的闲话
  const [aside, setAside] = useState<{ line: Line; hop?: boolean } | null>(null)
  const [shown, setShown] = useState(0)
  const pokes = useRef({ count: 0, at: 0 })
  const drawPoke = useBag<Line>(), drawChatter = useBag<Line>()
  const current = says[index % Math.max(1, says.length)]
  const key = says.map(s => s.id).join('|')
  // 同一件事有几种说法：这件事出现时随机挑一句，之后不变，免得字一直在跳
  const chosen = useRef(new Map<string, Line>())
  const lineOf = (say: MonkeySay) => { if (!chosen.current.has(say.id)) chosen.current.set(say.id, say.lines[Math.floor(Math.random() * say.lines.length)]); return chosen.current.get(say.id)! }
  useEffect(() => { setIndex(0); const ids = new Set(says.map(s => s.id)); for (const id of chosen.current.keys()) if (!ids.has(id)) chosen.current.delete(id) }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  // 有好几件事：隔一会儿换下一句
  useEffect(() => {
    if (says.length < 2 || aside) return
    const id = setTimeout(() => setIndex(i => (i + 1) % says.length), 7000)
    return () => clearTimeout(id)
  }, [index, says.length, aside])
  // 插话说完，过一会儿回到正事
  useEffect(() => { if (!aside) return; const id = setTimeout(() => setAside(null), 2200 + pick(aside.line).length * (lang === 'en' ? 45 : 110)); return () => clearTimeout(id) }, [aside]) // eslint-disable-line react-hooks/exhaustive-deps
  // 他自己会突然开口：有急事时少说，闲着时多说
  const busy = current?.mood === 'rush'
  const idle = !says.length || says.every(s => s.mood === 'happy' || s.id === 'empty')
  useEffect(() => {
    if (aside || busy || !says.length) return
    const wait = (idle ? 6000 : 13000) + Math.random() * (idle ? 7000 : 12000)
    const id = setTimeout(() => { if (!document.hidden) setAside({ line: drawChatter(chatterLines(hour)) }) }, wait)
    return () => clearTimeout(id)
  }, [aside, busy, idle, key, hour]) // eslint-disable-line react-hooks/exhaustive-deps
  const text = aside ? pick(aside.line) : current ? pick(lineOf(current)) : ''
  // 字一个个出来，像他正在说
  useEffect(() => {
    setShown(0)
    if (!text) return
    const id = setInterval(() => setShown(n => { if (n >= text.length) { clearInterval(id); return n } return n + 1 }), lang === 'en' ? 22 : 45)
    return () => clearInterval(id)
  }, [text, lang])
  const talking = !!text && shown < text.length
  const onPoke = () => {
    const now = Date.now()
    pokes.current = { count: now - pokes.current.at < 2500 ? pokes.current.count + 1 : 1, at: now }
    setAside({ line: pokes.current.count >= 4 ? POKED_TOO_MUCH[Math.floor(Math.random() * POKED_TOO_MUCH.length)] : drawPoke(POKES) })
  }
  const poke = aside
  const body = <><span>{text.slice(0, shown)}</span>{!poke && (current?.href || current?.connect) && shown >= text.length && <ChevronRight className={styles.go} aria-hidden />}</>
  return (
    <div className={styles.hero}>
      {/* 背景不用 <video>：有些钱包的内置浏览器不许视频在页面里播，一播就强制拉成全屏。
          改成动图（由同一段视频的下半截转成），浏览器把它当图片，不会全屏；不要动效的设备只显示第一帧。 */}
      <picture className="contents">
        <source media="(prefers-reduced-motion: reduce)" srcSet="/videos/wukong-background-first.jpg" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.video} src="/videos/wukong-background.webp" alt="" aria-hidden="true" decoding="async" draggable={false} style={{ background: 'url(/videos/wukong-background-first.jpg) 50% 100% / cover no-repeat' /* 动图还没下完时先垫第一帧 */ }} />
      </picture>
      <div className={styles.fade} />
      <div className={styles.monkey}><StoneMonkey mood={poke ? 'calm' : current?.mood ?? 'calm'} talking={talking} onPoke={onPoke} /></div>
      {text && <div key={text} className={styles.say} data-no-i18n aria-live="polite">
        {!poke && current?.href ? <Link href={current.href} className={styles.bubble} aria-label={text}>{body}</Link>
          : !poke && current?.connect ? <button type="button" className={styles.bubble} onClick={onConnect} aria-label={text}>{body}</button>
          : <p className={styles.bubble}>{body}</p>}
      </div>}
    </div>
  )
}
