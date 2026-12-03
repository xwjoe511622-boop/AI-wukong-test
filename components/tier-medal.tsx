/** 部族等级徽章：四枚徽章框（0 铜、I 银、II 金、III 红金），圆框正中写罗马数字。
 *  四张图对齐在同一画布上，圆框中心都在 (99, 87)；等级越高框越大越华丽，外面的光也越强。
 *  size 是宽度（px）；still 关掉旋转光芒和呼吸动画；flat 连光晕也去掉，只剩徽章本身（部族页用）。 */
const ROMAN = ['0', 'I', 'II', 'III']
export function TierMedalArt({ level, size = 58, still, flat, className = '' }: { level: number; size?: number; still?: boolean; flat?: boolean; className?: string }) {
  const l = Math.max(0, Math.min(3, level))
  const fs = l === 3 ? 40 : 44
  return <span aria-hidden className={`tier-medal is-l${l}${still ? ' is-still' : ''}${flat ? ' is-flat' : ''} ${className}`} style={{ width: size, height: Math.round(size * 216 / 198) }}>
    <svg viewBox="0 0 198 216">
      <image href={`/assets/tier/medal-${l}.png`} width="198" height="216" />
      {/* 大写字母和数字高约 0.68 倍字号，基线下移半个字高就正好在圆心 */}
      <text x="99" y={87 + fs * 0.34} textAnchor="middle" fontSize={fs} className="tier-medal-num" data-no-i18n>{ROMAN[l]}</text>
    </svg>
  </span>
}
