'use client'

import { useRouter } from 'next/navigation'
import { LEVELS, PREVIEW_ONLY } from '@/lib/game-data'
import { useProduct } from './product-provider'

/**
 * 测试入口：点一个阶段，立刻送来一只还没修炼的悟空并进它的修炼室，方便反复试「按住运功」。
 * 只在预览页里出现；线上网站打包时 PREVIEW_ONLY 为假，这里什么都不渲染，状态里也加不进去。
 */
export function TestTrainee() {
  const router = useRouter()
  const { act } = useProduct()
  if (!PREVIEW_ONLY) return null
  return <section aria-label="测试入口" className="rounded-xl border border-dashed border-[#7fd4c2]/50 bg-[#0d1a18]/70 p-3" data-no-i18n>
    <p className="text-[13px] font-semibold text-[#9fe6d6]">测试入口 · 仅预览页有，线上没有</p>
    <p className="mt-1 text-[12px] leading-5 text-stone-400">点一个阶段，立刻送来一只待修炼的悟空并进修炼室，可以反复点。</p>
    <div className="mt-2.5 grid grid-cols-4 gap-2">{LEVELS.map(level => <button type="button" key={level.id} onClick={() => { act({ type: 'demo-trainee', stage: level.id }); router.push(`/house/room/${level.id}`) }} className="min-h-10 rounded-lg border border-[#7fd4c2]/40 bg-black/40 px-1 text-[12px] text-[#d8f5ee] active:bg-[#7fd4c2]/20">{level.name}</button>)}</div>
  </section>
}
