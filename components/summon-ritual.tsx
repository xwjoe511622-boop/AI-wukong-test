'use client'

import { useEffect, useState } from 'react'
import type { WukongLevel } from '@/lib/game-data'
import { CAST_WINDOW_MINUTES, castEnd, resultAt, type Entry } from '@/lib/summon-preview'
import { PeachValue } from './peach-value'

const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }
const clock = (t: number) => new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false }).format(t)

/**
 * 开启后的 10 分钟：召唤页上半屏是金色法阵。
 * cast：法阵缓转，中间倒计时，下面「确认召唤」大按钮，红字提醒未召唤罚没；
 * matching：点过之后法阵点亮加速，「正在为你寻找传承人」，倒计时走到统一公布结果。
 */
export function SummonRitual({ entry, level, phase, now, onCast }: { entry: Entry; level: WukongLevel; phase: 'cast' | 'matching'; now: number; onCast: () => void }) {
  const [burst, setBurst] = useState(false)
  useEffect(() => { if (!burst) return; const t = setTimeout(() => setBurst(false), 1200); return () => clearTimeout(t) }, [burst])
  const left = (phase === 'cast' ? castEnd(entry) : resultAt(entry)) - now
  const urgent = phase === 'cast' && left <= 60_000
  return <section id="summon-action" aria-label={phase === 'cast' ? '召唤已开启' : '已确认召唤'} aria-live="polite" className={`summon-ritual scroll-mt-20 is-${phase} ${burst ? 'is-burst' : ''} ${urgent ? 'is-urgent' : ''}`}>
    <p className="ritual-kicker">{level.realm} · {level.name}</p>
    <h2 className="ritual-title">{phase === 'cast' ? '召唤已开启' : '已确认召唤'}</h2>
    <div className="ritual-circle" aria-hidden={phase === 'cast' ? undefined : true}>
      <svg viewBox="0 0 200 200" className="ritual-svg" aria-hidden>
        <g className="ritual-ring is-outer">
          <circle cx="100" cy="100" r="94" />
          <circle cx="100" cy="100" r="86" strokeDasharray="2 7" />
          {Array.from({ length: 12 }, (_, i) => <text key={i} x="100" y="15" transform={`rotate(${i * 30} 100 100)`}>{'乾坤震巽坎离艮兑天地人和'[i]}</text>)}
        </g>
        <g className="ritual-ring is-mid">
          <circle cx="100" cy="100" r="72" />
          <polygon points="100,30 160.6,135 39.4,135" />
          <polygon points="100,170 160.6,65 39.4,65" />
        </g>
        <g className="ritual-ring is-inner">
          <circle cx="100" cy="100" r="52" strokeDasharray="10 6" />
          <circle cx="100" cy="100" r="44" />
        </g>
      </svg>
      <div className="ritual-center">
        <span className={`ritual-time ${urgent ? 'is-urgent' : ''}`}>{mmss(left)}</span>
        <span className="ritual-time-label">{phase === 'cast' ? '后关闭' : '后公布结果'}</span>
      </div>
    </div>
    {phase === 'cast' ? <>
      <button type="button" className="btn-gold ritual-cta" onClick={() => { setBurst(true); try { navigator.vibrate?.([40, 30, 90]) } catch {} onCast() }}>确认召唤</button>
      <p className="ritual-warn">{CAST_WINDOW_MINUTES} 分钟内未确认，视为自动放弃本轮召唤资格{entry.paid ? '，所投入的蟠桃将自动失效，不予退还' : ''}</p>
    </> : <>
      <p className="ritual-seeking">正在为你寻找传承人<span className="match-dots" aria-hidden><i /><i /><i /></span></p>
      <p className="ritual-note">{clock(resultAt(entry))} 公布结果 · 可以离开，结果会通知你</p>
    </>}
    {entry.paid > 0 && <p className="ritual-held">已暂扣召唤蟠桃 <PeachValue cents={entry.paid} size="xs" /></p>}
  </section>
}
