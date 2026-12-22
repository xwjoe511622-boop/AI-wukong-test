import { LEVEL_BY_ID } from './game-data'
import type { ProductState } from './product-state'
import { matchAt, resultAt, CAST_WINDOW_MINUTES, type Entry } from './summon-preview'

/**
 * 召唤记录：一次召唤一行。
 * 结果：等待匹配（开启后那 10 分钟也算在内）/ 召唤失败（参与了但没有匹配成功）/ 召唤成功 / 未召唤（开启后 10 分钟内没点「确认召唤」，召唤蟠桃罚没）。
 * 「召唤成功」的意思是抢到了，和付没付款无关；抢到了还没打款的，旁边多一个「待处理」，打完款就没有了；
 * 抢到了却超时没付的，显示「召唤成功 · 逾期未支付」。
 * 消耗的召唤蟠桃后面跟一个去向：暂扣中（还没出结果，或成功了悟空还没进洞府）、召唤已用（悟空已进洞府）、
 * 已返还（没匹配到，全额退回）、逾期扣除（召唤成功却逾期未支付，召唤蟠桃转给了传承人）。
 */
export type SummonRecord = {
  key: string
  stage: string
  realm: string
  name: string
  result: 'waiting' | 'success' | 'missed' | 'overdue' | 'absent'
  /** 召唤成功了但还没打款：这一条还等着用户去办 */
  pending: boolean
  /** 结果下面的一句话：现在卡在哪一步 */
  step: string
  /** 出结果的时间；还没出结果时是预定的匹配时间 */
  time: number
  /** 时间前面的字：匹配时间（未出结果）/ 出结果的时间 */
  timeLabel: string
  joinedAt: number
  cents: number
  /** 召唤蟠桃的去向 */
  fate: '' | '暂扣中' | '召唤已用' | '已返还' | '逾期扣除' | '不退还'
  /** 点这一行去哪儿接着办 */
  href: string
}

export const RESULT_LABEL: Record<SummonRecord['result'], string> = { waiting: '等待匹配', success: '召唤成功', missed: '召唤失败', overdue: '召唤成功 · 逾期未支付', absent: '未确认召唤 · 蟠桃不退还' }

export function summonRecords(state: Pick<ProductState, 'entries' | 'trades'> | null | undefined, now: number): SummonRecord[] {
  if (!state) return []
  return state.entries.map((e: Entry): SummonRecord => {
    const level = LEVEL_BY_ID[e.stage], trade = state.trades.find(t => t.entryKey === e.key)
    const base = { pending: false, key: e.key, stage: e.stage, realm: level.realm, name: level.name, joinedAt: e.enteredAt, cents: e.paid }
    const room = `/house/room/${e.stage}`, world = `/world?stage=${e.stage}`
    if (e.status === 'waiting') {
      const open = now >= matchAt(e)
      return { ...base, result: 'waiting', pending: open && !e.summonedAt, step: e.summonedAt ? '已确认召唤，等待结果公布' : open ? `召唤已开启，${CAST_WINDOW_MINUTES} 分钟内点「确认召唤」` : `开启后 ${CAST_WINDOW_MINUTES} 分钟内须点「确认召唤」`, time: e.summonedAt ? resultAt(e) : matchAt(e), timeLabel: e.summonedAt ? '结果时间' : '开启时间', fate: e.paid ? '暂扣中' : '', href: world }
    }
    const time = e.settledAt ?? resultAt(e)
    if (e.status === 'missed') return { ...base, result: 'absent', step: `开启后 ${CAST_WINDOW_MINUTES} 分钟内未点「确认召唤」，未参与匹配`, time, timeLabel: '结果时间', fate: e.paid ? '不退还' : '', href: world }
    if (e.status === 'refunded') return { ...base, result: 'missed', step: '本轮没有匹配到，可以再次召唤', time, timeLabel: '结果时间', fate: e.paid ? '已返还' : '', href: world }
    if (e.status === 'forfeited') return { ...base, result: 'overdue', step: '没有在时限内完成支付，召唤蟠桃已转给传承人', time, timeLabel: '结果时间', fate: e.paid ? '逾期扣除' : '', href: trade ? `/me/trades/${encodeURIComponent(trade.id)}` : world }
    const adopted = e.adoptedAt !== undefined || trade?.status === 'completed'
    const step = adopted ? '悟空已进洞府' : trade?.status === 'awaiting_payment' ? '待你支付修炼值' : trade?.status === 'awaiting_confirm' ? '已支付，等传承人确认收款' : '召唤成功'
    return { ...base, result: 'success', pending: !adopted && trade?.status === 'awaiting_payment', step, time, timeLabel: '结果时间', fate: e.paid ? (adopted ? '召唤已用' : '暂扣中') : '', href: adopted ? room : trade ? `/me/trades/${encodeURIComponent(trade.id)}` : world }
  }).sort((a, b) => b.joinedAt - a.joinedAt)
}
