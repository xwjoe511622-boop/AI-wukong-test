/** 部族等级徽章：四枚徽章框（0 铜、I 银、II 金、III 红金），圆框正中写 0 / 1 / 2 / 3（阿拉伯数字，一眼看清是几级）。
 *  四张图对齐在同一画布上，圆框中心都在 (99, 87)；等级越高框越大越华丽，外面的光也越强。
 *  size 是宽度（px）；still 关掉旋转光芒和呼吸动画；flat 连光晕也去掉，只剩徽章本身（部族页用）。 */
/** 数字的颜色：等级越高越金。0 级暗铜灰，1 级淡金，2 级正金，3 级最亮的赤金 */
const NUM_STOPS = [
  ['#d8cfbf', '#a89c88', '#7a6f5e'],
  ['#fff6dc', '#ecd08c', '#c49a45'],
  ['#fff4c2', '#ffd45a', '#d8921a'],
  ['#fffbe8', '#ffe07a', '#ffb52e', '#e07a0a'],
]
export function TierMedalArt({ level, size = 58, still, flat, className = '' }: { level: number; size?: number; still?: boolean; flat?: boolean; className?: string }) {
  const l = Math.max(0, Math.min(3, level))
  const fs = 56
  const id = `tier-num-${l}`
  const stops = NUM_STOPS[l]
  return <span aria-hidden className={`tier-medal is-l${l}${still ? ' is-still' : ''}${flat ? ' is-flat' : ''} ${className}`} style={{ width: size, height: Math.round(size * 216 / 198) }}>
    <svg viewBox="0 0 198 216">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">{stops.map((c, i) => <stop key={i} offset={i / (stops.length - 1)} stopColor={c} />)}</linearGradient></defs>
      <image href={`/assets/tier/medal-${l}.webp`} width="198" height="216" />
      {/* 数字高约 0.7 倍字号，基线下移半个字高就正好在圆心 */}
      <text x="99" y={87 + fs * 0.35} textAnchor="middle" fontSize={fs} className="tier-medal-num" style={{ fill: `url(#${id})` }} data-no-i18n>{l}</text>
    </svg>
  </span>
}
