'use client'

import Link from 'next/link'
import { ChevronRight, Megaphone } from 'lucide-react'
import { ANNOUNCEMENTS } from '@/lib/announcements'

/** 首页公告条：常驻在悟空下方、今日待办上方，显示最新一条平台公告，文字从右往左慢慢滚动，点了去公告中心。没有公告就不显示 */
export function AnnounceBar() {
  const latest = ANNOUNCEMENTS[0]
  if (!latest) return null
  return <Link href="/me/announcements" className="announce-bar" aria-label={`平台公告：${latest.body}，查看全部公告`}>
    <Megaphone className="size-3.5 shrink-0 text-[#ffcf5c]" aria-hidden />
    <span className="announce-bar-tag">公告</span>
    {/* 两份同样的文字首尾相接，滚完一份正好接上，看起来不断；速度按字数算，大约每秒 3 个字 */}
    <span className="announce-marquee" style={{ ['--marquee-s' as string]: `${Math.max(12, Math.round(latest.body.length / 3))}s` }}>
      <span className="announce-marquee-track"><span>{latest.body}</span><span aria-hidden>{latest.body}</span></span>
    </span>
    <ChevronRight className="size-3.5 shrink-0 text-[var(--gold-400)]" aria-hidden />
  </Link>
}
