import { notFound } from 'next/navigation'
import { ProfileRelations } from '@/components/profile-relations'
import { ProfileRewardList } from '@/components/profile-reward-list'
import { ProfileRecordList } from '@/components/profile-record-list'
import { ProfileEncyclopedia } from '@/components/profile-encyclopedia'
import { ProfileServicePage } from '@/components/profile-service-pages'
import { ProfileWallet } from '@/components/profile-wallet'
import { ProfileLocked } from '@/components/profile-locked'
import { ProfileSummons } from '@/components/profile-summons'
import { ProfileCultivation } from '@/components/profile-cultivation'
import { ProfileRanking } from '@/components/profile-ranking'
import { NotificationList } from '@/components/notifications'
import { AssistantChat } from '@/components/assistant-chat'
import { MyTickets } from '@/components/support-ticket'

export default async function ProfileSectionPage({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<{ filter?: string; code?: string; mode?: string; stage?: string }> }) {
  const { section } = await params
  const search = await searchParams
  // 同行者与部族在同一页，/me/tribe 直接打开部族板块
  if (section === 'companions' || section === 'tribe') return <ProfileRelations key={section} initial={section} />
  if (section === 'rewards') return <ProfileRewardList key={search.filter ?? 'all'} initialFilter={search.filter} />
  if (section === 'encyclopedia') return <ProfileEncyclopedia />
  if (section === 'notifications') return <NotificationList />
  if (section === 'locked') return <ProfileLocked />
  if (section === 'summons') return <ProfileSummons key={search.stage ?? 'all'} stage={search.stage} />
  if (section === 'cultivation') return <ProfileCultivation />
  if (section === 'ranking') return <ProfileRanking />
  if (section === 'assistant') return <AssistantChat /> // 旧链接，和客服中心同一页
  if (section === 'tickets') return <MyTickets />
  if (section === 'wallet') return <ProfileWallet key={search.mode ?? 'default'} initialMode={search.mode} />
  const records: Record<string, { title: string; kind: string }> = {
    ledger: { title: '资产明细', kind: 'all' },
inheritance: { title: '传承记录', kind: 'inherit' },
  }
  if (records[section]) return <ProfileRecordList key={section} {...records[section]} />
  if (['announcements', 'support', 'security', 'language', 'about', 'join'].includes(section)) return <ProfileServicePage key={section} section={section} initialCode={typeof search.code === 'string' ? search.code.slice(0, 7) : ''} />
  notFound()
}
