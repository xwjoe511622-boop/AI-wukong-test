'use client'

import { useGame } from '@/lib/game-context'
import { LEVEL_BY_ID, AI_CUSTODY_FEE_PCT, GAS_FEE_PCT } from '@/lib/game-data'
import { PeachAmount } from './peach'

const labels = { welcome: '新手赠送', summon: '召唤成功', cycle: '修炼结算', inherit: '传承回收' }
const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
})

export function PlayerRecords({ section }: { section: 'ledger' | 'inherit' | 'rules' | null }) {
  const { ledger } = useGame()
  if (!section) return null
  const entries = section === 'inherit' ? ledger.filter((entry) => entry.kind === 'inherit') : ledger
  return (
    <section id="player-records" aria-labelledby="records-heading" className="panel rounded-2xl p-4">
      <h2 id="records-heading" className="mb-4 font-display text-lg font-bold text-gold">
        {section === 'rules' ? '召唤与规则' : section === 'inherit' ? '传承记录' : '蟠桃明细'}
      </h2>
      {section === 'rules' ? (
        <ul className="list-disc space-y-3 pl-4 text-xs leading-relaxed text-[var(--gold-200)]">
          <li>蟠桃是召唤与修炼的消耗单位，1蟠桃 = 1 USDT；可在「我的资产」用 USDT 购买。</li>
          <li>召唤仪式于北京时间每日11:00起依次开启，每阶段一个1小时召唤周期，周期开始前10分钟截止，截止前点「召唤」报名；召唤开启后 10 分钟内须点「确认召唤」才参与匹配（未确认的视为自动放弃，所投入的蟠桃不予退还），10 分钟到统一公布结果；召唤成功后承接人须在本轮周期结束前（开启后 1 小时）完成打款；打款逾期则暂扣的召唤蟠桃转给传承人。未确认召唤和逾期付款分开计次：未确认召唤第 1、2 次警告，第 3 次需联系客服恢复；逾期付款第 1 次警告，第 2 次暂停召唤和修炼，第 3 次需联系客服恢复。未确认召唤的次数在下一轮确认召唤时清零；逾期付款的次数只有成功付款一笔才清零（成功付款时两种一起清零）。漏修只会让你变成无效用户，不算违规，修炼一次即恢复。</li>
          <li>契约功能已取消。修炼值以 USDT 计，蟠桃只是召唤与修炼的消耗单位。召唤蟠桃在点召唤时暂扣，召唤失败全额退还并可继续参与后续召唤，悟空进洞府时扣除；修炼需要每天点一次，点了才扣当天的蟠桃、才有当天的修炼加成，漏了不能补。</li>
          <li>修炼天数走完后方可传承。用过悟空分身的悟空，收修炼增长的 {AI_CUSTODY_FEE_PCT}% 作为 AI Agent 服务费。另外，平台对召唤收取 Gas 费：悟空传承有利润的，收利润的 {GAS_FEE_PCT}%，只扣蟠桃，蟠桃不够时需先购买才能确认收款。</li>
          <li>已完成的操作同步更新余额与流水，可前往「我的」查看完整明细。</li>
          <li>旅程保存在当前浏览器，刷新或关闭后再打开都可继续；数据不跨设备同步。</li>
        </ul>
      ) : (
        <>
          <p className="mb-3 text-xs text-[var(--gold-500)]">最近 100 笔流水{section === 'inherit' ? '中的传承记录' : ''} · 北京时间</p>
          {entries.length === 0 ? <p className="py-4 text-center text-sm">暂无记录</p> : (
            <ul className="max-h-96 space-y-3 overflow-y-auto">
              {entries.map((entry) => (
                <li key={entry.id} className="border-b border-[rgba(212,148,26,0.2)] pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm">{labels[entry.kind]}{entry.result ? ` · ${LEVEL_BY_ID[entry.result.stage].name}` : ''}</span>
                    <span className="flex items-center gap-1 text-sm"><span>{entry.amount < 0 ? '−' : '+'}</span><PeachAmount value={Math.abs(entry.amount)} size="sm" /></span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--gold-500)]">{dateFormat.format(new Date(entry.createdAt))} · 结余 {entry.balance.toFixed(2)}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
