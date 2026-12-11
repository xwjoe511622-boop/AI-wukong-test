import { ALL_OPEN, CLOSED_LEVELS, OPEN_COUNT_CN, OPEN_LEVELS } from '@/lib/game-data'
import Link from 'next/link'
import { RealmList } from '@/components/realm-list'
import { SummonPreview } from '@/components/summon-preview'
import { GoldDivider, TitlePlaque } from '@/components/ornate'
import { isStage } from '@/lib/summon-preview'

export default async function WorldPage({ searchParams }: { searchParams: Promise<{ stage?: string | string[] }> }) {
  const { stage } = await searchParams
  if (stage !== undefined) {
    if (!isStage(stage)) return <section className="panel rounded-xl p-5 text-sm"><h1>未找到该仙境</h1><Link href="/world" className="btn-gold mt-4 inline-flex text-xs">返回七大仙境</Link></section>
    return <SummonPreview key={stage} stage={stage} />
  }
  return <div className="flex flex-col gap-5">
    <div className="hud-panel rounded-xl px-3 py-3"><TitlePlaque zh="七大仙境" en="SEVEN IMMORTAL REALMS" /><p className="mt-2 text-center text-xs text-[var(--gold-200)]">选择仙境 · 发起召唤 · 每日修炼</p><GoldDivider className="mx-auto mt-3 w-40" /></div>
    <RealmList />
    <p className="hud-panel rounded-lg px-3 py-3 text-center text-[12px] leading-relaxed text-[var(--gold-200)]">每日北京时间 {OPEN_LEVELS[0].summonHour}:00—{OPEN_LEVELS[OPEN_LEVELS.length - 1].summonHour}:00，{ALL_OPEN ? '七' : `前${OPEN_COUNT_CN}`}阶段依次召唤匹配<br />前 30 分钟召唤截止 · 每日 19:00 可以开启新一天的召唤{ALL_OPEN ? '' : ` · ${CLOSED_LEVELS.map(l => l.name).join('、')}未开放`}</p>
  </div>
}
