import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { summonRecords, RESULT_LABEL } = require('../lib/summon-records.ts')

const at = Date.UTC(2026, 11, 1, 2, 0)   // 北京时间 10:00
const entry = (stage, status, extra = {}) => ({ key: `k-${stage}-${status}`, stage, date: '2026-12-01', deadline: at + 3600e3, paid: 50, enteredAt: at, status, ...extra })

test('召唤记录：一次召唤一行，结果和召唤蟠桃的去向都说清楚；没匹配到的标「已返还」', () => {
  const state = {
    entries: [
      entry('stone_spirit', 'waiting', { enteredAt: at + 1 }),
      entry('spirit_monkey', 'refunded', { enteredAt: at + 2, settledAt: at + 3700e3 }),
      entry('wukong', 'success', { enteredAt: at + 3, settledAt: at + 3700e3 }),
      entry('battle_wukong', 'success', { enteredAt: at + 4, settledAt: at + 3700e3, adoptedAt: at + 5000e3 }),
      entry('great_sage', 'forfeited', { enteredAt: at + 5, settledAt: at + 3700e3 }),
    ],
    trades: [
      { id: 't-pay', role: 'payer', stage: 'wukong', status: 'awaiting_payment', entryKey: 'k-wukong-success' },
      { id: 't-late', role: 'payer', stage: 'great_sage', status: 'overdue', entryKey: 'k-great_sage-forfeited' },
    ],
  }
  const rows = summonRecords(state, at + 10)
  // 最近参与的排在最前
  assert.deepEqual(rows.map(r => r.name), ['齐天大圣', '斗战悟空', '悟空', '灵猴', '石灵'])
  const by = Object.fromEntries(rows.map(r => [r.name, r]))
  assert.deepEqual([by.石灵.result, by.石灵.fate, by.石灵.timeLabel], ['waiting', '暂扣中', '匹配时间'])
  assert.equal(by.石灵.time, at + 3600e3)
  assert.deepEqual([by.灵猴.result, by.灵猴.fate, RESULT_LABEL[by.灵猴.result]], ['missed', '已返还', '未匹配'])
  assert.equal(by.灵猴.time, at + 3700e3)
  assert.deepEqual([by.悟空.result, by.悟空.fate, by.悟空.step, by.悟空.href], ['success', '暂扣中', '待你支付修炼值', '/me/trades/t-pay'])
  assert.deepEqual([by.斗战悟空.result, by.斗战悟空.fate, by.斗战悟空.href], ['success', '已消耗', '/house/room/battle_wukong'])
  assert.deepEqual([by.齐天大圣.result, by.齐天大圣.fate, by.齐天大圣.href], ['overdue', '未返还', '/me/trades/t-late'])
  // 到了匹配时间还没出结果：显示匹配中
  assert.equal(summonRecords(state, at + 3600e3 + 1).find(r => r.name === '石灵').result, 'matching')
  // 不消耗蟠桃的召唤不显示去向；没有数据时是空列表
  assert.equal(summonRecords({ entries: [entry('stone_spirit', 'refunded', { paid: 0 })], trades: [] }, at)[0].fate, '')
  assert.deepEqual(summonRecords(null, at), [])
})
