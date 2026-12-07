import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
// 正式版规则（非体验版）：提现开放
delete process.env.NEXT_PUBLIC_WUKONG_TRIAL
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
  assert.equal(next.usdt, 48_000)
  assert.equal(next.records[0].kind, 'withdraw')
  assert.match(next.records[0].description, /BSC 地址 0x1212/)
})
