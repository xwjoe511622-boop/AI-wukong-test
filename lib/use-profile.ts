'use client'
import { uidOf } from './wallet'
import { nameFor } from './names'
import { useProduct } from '@/components/product-provider'
import { beijingDate } from './summon-preview'
import { COMPANION_DEPTH, tribeTier, type ProfileList, type ProfileSummary, type RewardRecord } from './profile-rules'
import type { ProductState } from './product-state'

export type MemberSort = 'newest' | 'oldest' | 'reward'
export const MEMBER_SORTS: [MemberSort, string][] = [['newest', '最新加入'], ['oldest', '最早加入'], ['reward', '带来奖励最多']]
/** 奖励明细只放平台发的团队奖励（同行、部族）；自己召唤赚的盈利在传承历史，达标奖励在召唤记录 */
const allRewards = (state: ProductState | null | undefined): RewardRecord[] => state?.rewards ?? []
export function useProfile() {
  const { state, ready, now } = useProduct()
  // 门槛只统计有效用户（本周期召唤过或洞府持有悟空）
  const direct = state?.members.filter(m => m.generation === 1 && m.valid !== false).length ?? 0
  // 同行者 = 一代 + 二代同行者（代数跟着同行奖励表）
  const companions = state?.members.filter(m => m.generation <= COMPANION_DEPTH && m.valid !== false).length ?? 0
  const members = state?.members.filter(m => m.valid !== false).length ?? 0
  const sum = (type?: 'companion' | 'tribe') => allRewards(state).filter(r => !type || r.rewardType === type).reduce((total, r) => total + r.amountCents, 0)
  const data: ProfileSummary | undefined = state ? { inviteCode: state.inviteCode, direct, companions, members, companionsTotal: state.members.filter(m => m.generation <= COMPANION_DEPTH).length, membersTotal: state.members.length, level: tribeTier(direct, members)?.level ?? 0, companionCents: sum('companion'), tribeCents: sum('tribe'), totalCents: sum(), todayCents: allRewards(state).filter(r => beijingDate(Date.parse(r.createdAt)) === beijingDate(now)).reduce((total, r) => total + r.amountCents, 0) } : undefined
  return { data, error: undefined as Error | undefined, isLoading: !ready, mutate: async () => data }
}
/** 成员可按代数（1 / 2 … 表示第几代；deep 表示同行者之后更深的层级）；同行者板块只含同行者那几代和是否有效用户分类查询 */
export function useProfileList(section: string, filter = 'all', page = 0, validity: 'all' | 'valid' | 'invalid' = 'all', keyword = '', sort: MemberSort = 'newest') {
  const { state, ready } = useProduct()
  const kinds: Record<string, string[]> = { lock: ['summon_lock'], return: ['summon_return'], contracts: ['contract'], cultivation: ['cycle'], inherit: ['inherit'], inheritance: ['inherit'], summon: ['summon_lock', 'summon', 'summon_return'], companion: ['companion'], tribe: ['tribe'], recharge: ['recharge', 'buy_pay'], pay: ['summon_pay', 'summon_forfeit', 'summon_missed'], transfer: ['transfer_out', 'transfer_in'] }
  // 金额为 0 的流水只是状态说明（已由通知承担），不进资产明细
  const records = section === 'records' ? (state?.records ?? []).filter(r => r.amountCents !== 0).filter(r => filter === 'real' ? r.currency === 'real' || r.currency === 'real_usdt' : r.currency !== 'real' && r.currency !== 'real_usdt').filter(r => filter === 'all' || filter === 'real' || (kinds[filter] ?? [filter]).includes(r.kind)) : []
  const rewards = section === 'rewards' ? allRewards(state).filter(r => filter === 'all' || r.rewardType === filter).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)) : []
  // 每位成员累计为我带来的奖励：同行奖励与部族奖励相加
  const rewardBy = new Map<string, number>()
  for (const r of state?.rewards ?? []) rewardBy.set(r.sourceUserId, (rewardBy.get(r.sourceUserId) ?? 0) + r.amountCents)
  const members = ['companions', 'tribe'].includes(section) ? (state?.members ?? []).filter(m => section === 'tribe' || m.generation <= COMPANION_DEPTH).filter(m => filter === 'all' || (filter === 'deep' ? m.generation > COMPANION_DEPTH : m.generation === Number(filter))).filter(m => validity === 'all' || (m.valid !== false) === (validity === 'valid')).filter(m => !keyword.trim() || m.uid.toLowerCase().includes(keyword.trim().toLowerCase()) || uidOf(m.uid).includes(keyword.trim()) || nameFor(m.uid, m.nickname).toLowerCase().includes(keyword.trim().toLowerCase())).map(m => ({ ...m, rewardCents: rewardBy.get(m.uid) ?? 0 })).sort((a, b) => sort === 'reward' ? b.rewardCents - a.rewardCents || Date.parse(b.joinedAt) - Date.parse(a.joinedAt) : (sort === 'oldest' ? 1 : -1) * (Date.parse(a.joinedAt) - Date.parse(b.joinedAt))) : []
  const data: (ProfileList & { total: number }) | undefined = state ? { total: Math.max(records.length, rewards.length, members.length), records: records.slice(page * 30, (page + 1) * 30), members: members.slice(page * 30, (page + 1) * 30), rewards: rewards.slice(page * 30, (page + 1) * 30), hasMore: Math.max(records.length, rewards.length, members.length) > (page + 1) * 30 } : undefined
  return { data, error: undefined as Error | undefined, isLoading: !ready, mutate: async () => data }
}
