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
  assert.deepEqual([by.石灵.result, by.石灵.fate, by.石灵.timeLabel, by.石灵.pending], ['waiting', '暂扣中', '开启时间', false])
  assert.equal(by.石灵.time, at + 3600e3)
  assert.deepEqual([by.灵猴.result, by.灵猴.fate, RESULT_LABEL[by.灵猴.result]], ['missed', '已返还', '召唤失败'])
  assert.equal(by.灵猴.time, at + 3700e3)
  // 召唤成功 = 抢到了；还没打款的多一个「待处理」
  assert.deepEqual([by.悟空.result, by.悟空.pending, by.悟空.fate, RESULT_LABEL[by.悟空.result]], ['success', true, '暂扣中', '召唤成功'])
  assert.deepEqual([by.斗战悟空.result, by.斗战悟空.pending, by.斗战悟空.fate], ['success', false, '召唤已用'])
  assert.deepEqual([by.齐天大圣.result, by.齐天大圣.pending, by.齐天大圣.fate], ['overdue', false, '逾期扣除'])
  // 开启后还没点「确认召唤」：仍是等待，但标「待处理」；点了之后时间换成公布结果的时刻
  const open = summonRecords(state, at + 3600e3 + 1).find(r => r.name === '石灵')
  assert.deepEqual([open.result, open.pending], ['waiting', true])
  const cast = summonRecords({ ...state, entries: [entry('stone_spirit', 'waiting', { enteredAt: at + 1, summonedAt: at + 3600e3 + 30e3 })] }, at + 3600e3 + 60e3)[0]
  assert.deepEqual([cast.pending, cast.timeLabel, cast.time], [false, '结果时间', at + 3600e3 + 600e3])
  // 10 分钟内没点：未召唤 · 已罚没
  const missed = summonRecords({ entries: [entry('stone_spirit', 'missed', { settledAt: at + 3900e3 })], trades: [] }, at + 4000e3)[0]
  assert.deepEqual([missed.result, missed.fate, RESULT_LABEL[missed.result]], ['absent', '不退还', '未确认召唤 · 蟠桃不退还'])
  // 已打款、等传承人确认：用户自己没事可做了，不再标待处理
  const paid = summonRecords({ entries: state.entries, trades: [{ ...state.trades[0], status: 'awaiting_confirm' }, state.trades[1]] }, at + 10).find(r => r.name === '悟空')
  assert.deepEqual([paid.result, paid.pending], ['success', false])
  // 不消耗蟠桃的召唤不显示去向；没有数据时是空列表
  assert.equal(summonRecords({ entries: [entry('stone_spirit', 'refunded', { paid: 0 })], trades: [] }, at)[0].fate, '')
  assert.deepEqual(summonRecords(null, at), [])
})
