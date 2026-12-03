import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { rewardParts, tribeTier } = require('../lib/profile-rules.ts')

test('部族晋升同时满足一代同行者与全部成员门槛（5/50、10/150、20/300）', () => {
  for (const [direct, members, level] of [[0,0,0],[4,100,0],[20,49,0],[5,50,1],[9,150,1],[10,149,1],[10,150,2],[19,300,2],[20,299,2],[20,300,3],[100,1000,3]]) {
    assert.equal(tribeTier(direct, members)?.level ?? 0, level)
  }
})
test('Ⅱ阶部族 20%：一代 15%+20%，二代 10%+20%，三代 5%+20%，更深层仅 20%，分别记账', () => {
  for (const [generation, expected] of [[1,3500],[2,3000],[3,2500],[4,2000],[50,2000]]) {
    const parts = rewardParts(10000, generation, 2)
    assert.equal(parts.reduce((n, p) => n + p.amountCents, 0), expected)
    assert.equal(parts.length, generation <= 3 ? 2 : 1)
    assert.equal(parts.find(p => p.type === 'tribe')?.amountCents, 2000)
  }
})
test('同行奖励三代：一代 15%、二代 10%、三代 5%；第四代起没有；未达Ⅰ阶没有部族奖励', () => {
  assert.deepEqual(rewardParts(10000, 4, 0), [])
  assert.deepEqual(rewardParts(10000, 3, 0), [{ type: 'companion', rate: 5, amountCents: 500 }])
  assert.deepEqual(rewardParts(10000, 2, 0), [{ type: 'companion', rate: 10, amountCents: 1000 }])
  assert.deepEqual(rewardParts(10000, 1, 0), [{ type: 'companion', rate: 15, amountCents: 1500 }])
})
test('部族奖励按级差：只拿超出线上已发比例的部分；同阶或线上更高阶为 0；同行奖励不参与级差', () => {
  // 我Ⅲ阶 30%，线上最高Ⅱ阶 20% → 10%
  assert.deepEqual(rewardParts(10000, 4, 3, 2), [{ type: 'tribe', rate: 10, amountCents: 1000, lineRate: 20 }])
  assert.deepEqual(rewardParts(10000, 4, 3, 1), [{ type: 'tribe', rate: 20, amountCents: 2000, lineRate: 10 }])
  // 平级、线上更高：没有部族奖励
  assert.deepEqual(rewardParts(10000, 4, 2, 2), [])
  assert.deepEqual(rewardParts(10000, 4, 1, 3), [])
  // 二代同行者的同行奖励照拿，部族部分按级差
  assert.deepEqual(rewardParts(10000, 2, 2, 2), [{ type: 'companion', rate: 10, amountCents: 1000 }])
  assert.deepEqual(rewardParts(10000, 2, 3, 1), [{ type: 'companion', rate: 10, amountCents: 1000 }, { type: 'tribe', rate: 20, amountCents: 2000, lineRate: 10 }])
  // 一条线上三级各拿各的，合计不超过最高阶比例
  assert.equal(rewardParts(10000, 4, 1, 0)[0].amountCents + rewardParts(10000, 5, 2, 1)[0].amountCents + rewardParts(10000, 6, 3, 2)[0].amountCents, 3000)
})
test('无盈利、负数、非整数不发奖，最小单位正确舍入', () => {
  for (const amount of [0, -100, 100.5, NaN, Infinity]) assert.deepEqual(rewardParts(amount, 1, 3), [])
  assert.equal(rewardParts(5, 1, 0)[0].amountCents, 1)
  assert.deepEqual(rewardParts(1, 3, 1), [])
})
