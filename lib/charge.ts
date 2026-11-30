/**
 * 「按住运功」的蓄力信号：按钮按住时一路把进度（0–1）广播出去，修炼之境的画面收到后跟着聚光、收圈、震动。
 * 按钮和画面是两个互不相干的组件，所以用一个窗口事件传话。
 */
export type ChargeSignal = number | 'done' | 'cancel'
const EVENT = 'wukong-charge'

export function emitCharge(signal: ChargeSignal) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent<ChargeSignal>(EVENT, { detail: signal }))
}

export function onCharge(listener: (signal: ChargeSignal) => void) {
  const handle = (event: Event) => listener((event as CustomEvent<ChargeSignal>).detail)
  window.addEventListener(EVENT, handle)
  return () => window.removeEventListener(EVENT, handle)
}

/** 按住时手机的震动：一下比一下密、一下比一下重，铺满整个蓄力时长（iPhone 的浏览器不支持震动） */
export function chargeVibration(ms: number): number[] {
  const pattern: number[] = []
  for (let t = 0; t < ms;) {
    const k = t / ms, pulse = Math.round(10 + k * 26), gap = Math.round(120 - k * 95)
    pattern.push(pulse, gap); t += pulse + gap
  }
  return pattern
}
