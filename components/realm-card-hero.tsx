'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { starText, type WukongLevel } from '@/lib/game-data'
import { useSound } from '@/lib/sound'
import type { SoundName } from '@/lib/sound-engine'
import { LOCKED_LINE, REALM_VOICE, type Line, type RealmState } from '@/lib/realm-voice'
import { useLang } from './lang-provider'
import { LivingCharacter, RIGS } from './living-character'

const MOTES = 16

// 每阶段一层专属"活"元素：石灵浮石、灵猴飞叶、悟空气环、斗战火星、大圣金芒、天命法印
const MOTE_KIND: Record<string, string> = {
  stone_spirit: 'shard',
  spirit_monkey: 'leaf',
  wukong: 'ring',
  battle_wukong: 'ember',
  great_sage: 'ray',
  destiny_sage: 'sigil',
  infinite_sage: 'mist',
}

// 用固定的伪随机序列铺粒子位置，保证服务端与客户端渲染一致
const spread = (i: number, seed: number) => ((i * 9301 + seed * 49297) % 233280) / 233280

/**
 * 七个阶段各有各的出场，级别越高越「高级」：前四个动作越来越大，后三个动作越来越少。
 * land：从开始到他落定那一下隔多少毫秒（要和 CSS 里的节拍对上），到点通知人物：披风炸开 / 风起 / 眼睛亮起；
 * ms：整段出场多长（这段时间里点一下可以跳过）。
 */
const GRAND: Record<string, { land: number; ms: number }> = {
  stone_spirit: { land: 900, ms: 1700 },   // 破壳：石头震、裂开、碎片四溅，他探出来晃一下才站稳
  spirit_monkey: { land: 760, ms: 1500 },  // 蹦出来：一个跟头翻进来，落地弹两下
  wukong: { land: 520, ms: 1400 },         // 跳出来：从上方跃下，落地一蹲
  battle_wukong: { land: 740, ms: 1600 },  // 杀到：一棒砸地，人从远处冲到眼前
  great_sage: { land: 700, ms: 1900 },     // 驾临：金光自天而降，砸落、披风炸开，眼睛最后亮
  destiny_sage: { land: 550, ms: 2600 },   // 显现：天暗、风起，人从光里显形，棒上金光自下而上点亮
  infinite_sage: { land: 1700, ms: 3000 }, // 你才看见他：全黑，光环亮起，他已经站在那里
}
const SHARDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

/** state：你在这个仙境里走到哪一步了，他被点到时会照着这个说话 */
export function RealmCardHero({ level, state = 'idle' }: { level: WukongLevel; state?: RealmState }) {
  const [revealed, setRevealed] = useState(false)
  const kind = MOTE_KIND[level.id] ?? 'ring'
  const { play } = useSound()
  const soundedRef = useRef(false)
  // 已开放、且做了骨架的人物是活的：会呼吸眨眼、跟着手指看，点他会说一句
  const rig = level.isOpen ? RIGS[level.id] : undefined
  const voice = REALM_VOICE[level.id]
  const { lang } = useLang()
  const [alive, setAlive] = useState(false)
  const [said, setSaid] = useState<{ text: string; n: number } | null>(null)
  const [shown, setShown] = useState(0)
  // 两袋话各自随机抽、抽完再洗：一袋讲眼下该做什么，一袋讲他自己
  const bags = useRef<{ key: string; state: Line[]; lore: Line[]; taps: number }>({ key: '', state: [], lore: [], taps: 0 })
  const speak = () => {
    let line = LOCKED_LINE
    if (level.isOpen && voice) {
      const b = bags.current
      if (b.key !== state) { b.key = state; b.state = []; b.taps = 0 }
      const draw = (bag: 'state' | 'lore', all: Line[]) => { if (!b[bag].length) b[bag] = [...all].sort(() => Math.random() - .5); return b[bag].pop() ?? all[0] }
      // 有事要办时先说正事，再穿插着讲他自己；没事时（可以召唤）两样对半
      const urgent = state !== 'idle' && state !== 'owned'
      const sayState = b.taps === 0 || (urgent ? b.taps % 3 !== 2 : b.taps % 2 === 0)
      line = sayState ? draw('state', voice[state]) : draw('lore', voice.lore)
      b.taps++
    }
    setSaid(old => ({ text: line[lang === 'en' ? 1 : 0], n: (old?.n ?? 0) + 1 }))
  }
  // 字一个个出来；说完停一会儿收起
  useEffect(() => {
    if (!said) return
    setShown(0)
    const typing = setInterval(() => setShown(n => { if (n >= said.text.length) { clearInterval(typing); return n } return n + 1 }), lang === 'en' ? 22 : 45)
    const hide = setTimeout(() => setSaid(null), 2400 + said.text.length * (lang === 'en' ? 45 : 110))
    return () => { clearInterval(typing); clearTimeout(hide) }
  }, [said]) // eslint-disable-line react-hooks/exhaustive-deps
  const talking = !!said && shown < said.text.length

  // 人物显形的同一刻播放该仙境入场音，只触发一次
  // 专属出场：每次打开网站，头一回进这个仙境播完整版；待在网站里来回切，就播简短的通用版
  const [entrance, setEntrance] = useState<'grand' | 'quick'>('quick')
  const [landKey, setLandKey] = useState(0)
  const landTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const grandUntil = useRef(0)
  const sectionRef = useRef<HTMLElement>(null)
  // 出场还没播完时点一下：直接跳到站定
  const skip = () => {
    if (performance.now() > grandUntil.current) return
    grandUntil.current = 0
    for (const a of sectionRef.current?.getAnimations({ subtree: true }) ?? []) { try { if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish() } catch {} }
    clearTimeout(landTimer.current); setLandKey(k => k + 1)
  }
  useEffect(() => () => clearTimeout(landTimer.current), [])
  const reveal = () => {
    if (revealed) return
    let grand = false
    if (GRAND[level.id] && level.isOpen && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      try { grand = !sessionStorage.getItem(`wukong-entered:${level.id}`); sessionStorage.setItem(`wukong-entered:${level.id}`, '1') } catch { grand = true }
    }
    if (grand) { setEntrance('grand'); grandUntil.current = performance.now() + GRAND[level.id].ms; landTimer.current = setTimeout(() => setLandKey(k => k + 1), GRAND[level.id].land) }
    setRevealed(true)
    if (!soundedRef.current) {
      soundedRef.current = true
      play(`realm:${level.id}` as SoundName)
    }
  }

  return (
    <section
      className="realm-hero"
      ref={sectionRef}
      onPointerDownCapture={skip}
      data-revealed={revealed}
      data-entrance={entrance}
      data-realm={level.id}
      data-locked={!level.isOpen}
      style={{ '--realm-aura': level.accent } as CSSProperties}
      aria-labelledby={`realm-character-${level.id}`}
    >
      {/* 远景：仙境封面缓慢推近，构成视差底层 */}
      <div className="realm-hero-scenery" aria-hidden="true">
        <Image src={level.realmCover} alt="" fill preload sizes="(max-width: 480px) 100vw, 448px" className={`object-cover ${level.isOpen ? '' : 'grayscale'}`} />
      </div>

      <div className="realm-hero-stage">
        {/* 中景：逆向旋转的法环 + 背光 */}
        <div className="realm-hero-ring" aria-hidden="true" />
        <div className="realm-hero-halo" aria-hidden="true" />

        {/* 入场特效：劈光、白闪、两道冲击波（只播一次） */}
        <div className="realm-hero-beam" aria-hidden="true" />
        <div className="realm-hero-shock realm-hero-shock-a" aria-hidden="true" />
        <div className="realm-hero-shock realm-hero-shock-b" aria-hidden="true" />
        <div className="realm-hero-flash" aria-hidden="true" />

        {/* 前景粒子 */}
        <div className={`realm-motes realm-motes-${kind}`} aria-hidden="true">
          {Array.from({ length: MOTES }, (_, i) => (
            <span
              key={i}
              style={{
                '--x': `${spread(i, 1) * 100}%`,
                '--y': `${spread(i, 2) * 100}%`,
                '--d': `${(5 + spread(i, 3) * 6).toFixed(2)}s`,
                '--delay': `${(-spread(i, 4) * 12).toFixed(2)}s`,
                '--s': (0.5 + spread(i, 5)).toFixed(2),
                '--r': `${Math.round(spread(i, 6) * 360)}deg`,
              } as CSSProperties}
            />
          ))}
        </div>

        {/* 石灵破壳时溅出去的碎石 */}
        {entrance === 'grand' && level.id === 'stone_spirit' && (
          <div className="realm-shards" aria-hidden="true">
            {SHARDS.map(i => (
              <span key={i} style={{ backgroundImage: `url(/assets/monkey/shard${i}.webp)`, '--dx': `${Math.round((spread(i, 11) - .5) * 300)}px`, '--dy': `${Math.round(-60 - spread(i, 12) * 190)}px`, '--r': `${Math.round((spread(i, 13) - .5) * 900)}deg`, '--s': (0.7 + spread(i, 14) * 0.9).toFixed(2), '--delay': `${(spread(i, 15) * 0.09).toFixed(2)}s` } as CSSProperties} />
            ))}
          </div>
        )}

        {/* 人物：贴底立于舞台，占满高度 */}
        <div className="realm-hero-reveal">
          <div className="realm-hero-breathe">
            <Image
              src={level.characterImage}
              alt={`${level.name}角色立绘`}
              width={1024}
              height={1536}
              preload
              sizes="(max-width: 480px) 100vw, 448px"
              className="realm-hero-art"
              style={alive ? { opacity: 0 } : undefined}
              onLoad={reveal}
              onClick={rig ? undefined : speak}
            />
            {rig && <LivingCharacter rig={rig} talking={talking} onPoke={speak} onReady={() => setAlive(true)} landKey={landKey} />}
          </div>
        </div>
        {said && <p key={said.n} className="realm-say" data-no-i18n aria-live="polite">{said.text.slice(0, shown)}</p>}
        <div className="realm-hero-ground" aria-hidden="true" />
        <div className="realm-hero-vignette" aria-hidden="true" />
      </div>

      {/* 人物名与介绍：独立于舞台，落在人物脚下的实底标题带上，不与立绘重叠 */}
      <div className="realm-hero-caption">
        <p className="flex items-center justify-center gap-3 text-[12px] tracking-wide text-[var(--gold-200)]">
          <span aria-label={`${level.stars}星`} className="text-[var(--gold-400)]">{starText(level.stars)}</span>
          <span>{level.tier}</span>
          {!level.isOpen && (
            <span className="rounded-full border border-[var(--gold-600)]/50 px-2 py-0.5 text-[12px] tracking-wide text-[var(--gold-200)]">未开放</span>
          )}
        </p>
        <h2 id={`realm-character-${level.id}`} className="realm-hero-title font-display text-[2.4rem] font-black leading-none tracking-[0.18em] text-gold">
          {level.name}
        </h2>
        <p className="realm-hero-lore px-4 pt-1 text-center text-xs leading-6 text-[var(--gold-100)]/85">{level.lore}</p>
      </div>
    </section>
  )
}
