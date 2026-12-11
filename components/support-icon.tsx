/** 客服耳机图标：头梁 + 两只实心耳罩 + 麦克风，小尺寸下也一眼看出是耳机 */
export function SupportIcon({ className = '' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    {/* 头梁 */}
    <path d="M4.5 13.5v-1.5a7.5 7.5 0 0 1 15 0v1.5" />
    {/* 左右耳罩（实心） */}
    <rect x="2.5" y="13" width="4.5" height="6.5" rx="1.8" fill="currentColor" />
    <rect x="17" y="13" width="4.5" height="6.5" rx="1.8" fill="currentColor" />
    {/* 麦克风：从右耳罩伸到嘴边 */}
    <path d="M19.2 19.5v.5a2.5 2.5 0 0 1-2.5 2.5H13.5" strokeWidth={1.8} />
    <rect x="11" y="21.2" width="3" height="2.4" rx="1.2" fill="currentColor" stroke="none" />
  </svg>
}
