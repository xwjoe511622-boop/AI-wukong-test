import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
// 正式版规则（非体验版）：提现开放
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { createProduct, productTransition: transition } = require('../lib/product-state.ts')
const now = Date.parse('2026-12-07T21:00:00+08:00')
const me = '0x3f9a11112222333344445555666677778888c21b'
const to = '0x' + '12'.repeat(20)

test('充值：低于最低 10 USDT 不入账；同一笔只入账一次', () => {
  const s = createProduct(now, me)
  assert.equal(transition(s, { type: 'deposit', amountCents: 999, txHash: 'a' }, now).state.usdt, s.usdt)
  const one = transition(s, { type: 'deposit', amountCents: 1_000, txHash: 'b' }, now).state
  assert.equal(one.usdt, s.usdt + 1_000)
  assert.match(one.records[0].description, /专属充值地址/)
  assert.equal(transition(one, { type: 'deposit', amountCents: 1_000, txHash: 'b' }, now).state.usdt, one.usdt)
})

test('提现：要 BSC 地址、最低 10 USDT、余额够；资产明细记收款地址', () => {
  const s = { ...createProduct(now, me), usdt: 50_000 }
  assert.equal(transition(s, { type: 'withdraw', amountCents: 2_000, to: '0x123' }, now).state, s)
  assert.equal(transition(s, { type: 'withdraw', amountCents: 999, to }, now).state, s)
  assert.equal(transition(s, { type: 'withdraw', amountCents: 60_000, to }, now).state, s)
  const next = transition(s, { type: 'withdraw', amountCents: 2_000, to }, now).state
  // 提 20，余额扣 20，手续费 2 从里面扣、单独记一笔，到账 18
  assert.equal(next.usdt, 48_000)
  assert.equal(next.records[0].kind, 'withdraw'); assert.equal(next.records[0].amountCents, -1_800)
  assert.equal(next.records[1].kind, 'withdraw_fee'); assert.equal(next.records[1].amountCents, -200)
  // 余额全部提走也可以
  assert.equal(transition(s, { type: 'withdraw', amountCents: 50_000, to }, now).state.usdt, 0)
  assert.match(next.records[0].description, /BSC 地址 0x1212/)
})

test('充值提示：检测到 → 确认中进度 → 到账，各发一条资产通知；低于最低不入账也通知', () => {
  const s = createProduct(now, me)
  let next = transition(s, { type: 'deposit-seen', amountCents: 10_000, txHash: 'c', confirmations: 3 }, now).state
  assert.equal(next.usdt, s.usdt)
  assert.equal(next.records[0].status, 'confirming')
  assert.equal(next.notifications[0].title, '检测到一笔充值')
  assert.equal(next.notifications[0].kind, 'asset')
  next = transition(next, { type: 'deposit-seen', amountCents: 10_000, txHash: 'c', confirmations: 9 }, now).state
  assert.equal(next.records[0].confirmations, 9)
  assert.equal(next.notifications.length, 1)
  next = transition(next, { type: 'deposit', amountCents: 10_000, txHash: 'c' }, now + 60_000).state
  assert.equal(next.usdt, s.usdt + 10_000)
  assert.equal(next.records.filter(r => r.id === 'deposit-c').length, 1)
  assert.equal(next.records[0].status, 'credited')
  assert.equal(next.notifications[0].title, '充值成功')
  const small = transition(s, { type: 'deposit', amountCents: 500, txHash: 'd' }, now).state
  assert.equal(small.usdt, s.usdt)
  assert.equal(small.records[0].status, 'rejected')
  assert.equal(small.notifications[0].title, '充值未入账')
})

test('提现提示：已提交 → 已转出 → 已到账；失败全额退回', () => {
  const s = { ...createProduct(now, me), usdt: 50_000 }
  const hash = '0x' + 'ab'.repeat(32)
  let next = transition(s, { type: 'withdraw', amountCents: 2_000, to }, now).state
  const id = next.records[0].id
  assert.equal(next.records[0].status, 'processing')
  assert.equal(next.notifications[0].title, '提现申请已提交')
  next = transition(next, { type: 'withdraw-update', id, status: 'sent', txHash: hash }, now).state
  assert.equal(next.records[0].txHash, hash)
  assert.equal(next.notifications[0].title, '提现已转出')
  next = transition(next, { type: 'withdraw-update', id, status: 'done' }, now).state
  assert.equal(next.records[0].status, 'done')
  assert.equal(next.notifications[0].title, '提现已到账')
  assert.equal(transition(next, { type: 'withdraw-update', id, status: 'failed' }, now).state, next)
  const sub = transition(s, { type: 'withdraw', amountCents: 2_000, to }, now).state
  const failed = transition(sub, { type: 'withdraw-update', id: sub.records[0].id, status: 'failed', reason: '收款地址异常' }, now).state
  assert.equal(failed.usdt, 50_000)
  assert.equal(failed.notifications[0].title, '提现失败，已退回')
  assert.equal(failed.records.find(r => r.id === sub.records[0].id).status, 'failed')
})

test('购买蟠桃：数量必须是 10 的倍数', () => {
  const s = { ...createProduct(now, me), usdt: 50_000 }
  assert.equal(transition(s, { type: 'buy-peach', amountCents: 1_500 }, now).state, s)
  assert.match(transition(s, { type: 'buy-peach', amountCents: 1_050 }, now).message, /10 的倍数/)
  const ok = transition(s, { type: 'buy-peach', amountCents: 2_000 }, now).state
  assert.equal(ok.usdt, 48_000)
})

test('旧通知和记录里的「预约」读出来时换掉', () => {
  const { parseProduct, dropReserve } = require('../lib/product-state.ts')
  const s = createProduct(now, me)
  const old = { ...s, notifications: [{ id: 'x', title: '石灵 · 本轮召唤未成功', body: '暂扣的蟠桃已全额退还，可继续预约后续召唤。', at: now, href: '/' }], records: [{ id: 'r', kind: 'reserve', amountCents: -100, createdAt: new Date(now).toISOString(), description: '石灵预约召唤：暂扣召唤蟠桃与修炼蟠桃。' }, ...s.records] }
  const parsed = parseProduct(JSON.stringify(old))
  assert.equal(parsed.notifications[0].body, '暂扣的蟠桃已全额退还，可继续参与后续召唤。')
  assert.doesNotMatch(parsed.records[0].description, /预约/)
  assert.equal(dropReserve('召唤成功，预约时暂扣的 1 蟠桃'), '召唤成功，召唤时暂扣的 1 蟠桃')
})
