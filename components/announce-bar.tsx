'use client'

import Link from 'next/link'
import { ChevronRight, Megaphone } from 'lucide-react'
import { ANNOUNCEMENTS } from '@/lib/announcements'

/** 首页公告条：常驻在悟空下方、今日待办上方，显示最新一条平台公告，点了去公告中心。没有公告就不显示 */
export function AnnounceBar() {
  const latest = ANNOUNCEMENTS[0]
  if (!latest) return null
  return <Link href="/me/announcements" className="announce-bar" aria-label={`平台公告：${latest.body}，查看全部公告`}>
    <Megaphone className="size-3.5 shrink-0 text-[#ffcf5c]" aria-hidden />
    <span className="announce-bar-tag">公告</span>
    <span className="min-w-0 flex-1 truncate">{latest.body}</span>
    <ChevronRight className="size-3.5 shrink-0 text-[var(--gold-400)]" aria-hidden />
  </Link>
}
