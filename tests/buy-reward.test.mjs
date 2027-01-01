import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { buyRewardRate, buyRewardSplit, buyRewardSettleSplit, buyRewardCents, nextBuyTier } = require('../lib/buy-reward.ts')
const { createProduct, productTransition: transition } = require('../lib/product-state.ts')

test('比例按整个部族有效人数：不足 10 人为 0，两档之间按低档，最高 50%', () => {
  assert.equal(buyRewardRate(9), 0)
  assert.equal(buyRewardRate(10), 5)
  assert.equal(buyRewardRate(120), 15)
  assert.equal(buyRewardRate(1_999), 45)
  assert.equal(buyRewardRate(5_000), 50)
  assert.deepEqual(nextBuyTier(120), { need: 80, rate: 20 })
  assert.equal(nextBuyTier(2_000), null)
})

test('差额：需求里的例子 20%、30%、40%、50% → 20、10、10、10，共 50', () => {
  const split = buyRewardSplit([20, 30, 40, 50])
  assert.deepEqual(split, [20, 10, 10, 10])
  assert.deepEqual(split.map(d => buyRewardCents(10_000, d)), [2_000, 1_000, 1_000, 1_000])
})

test('差额：相同或更低比例拿 0；累计不超过 50%；没分完的不发', () => {
  assert.deepEqual(buyRewardSplit([20, 20, 10, 30]), [20, 0, 0, 10])
  assert.deepEqual(buyRewardSplit([50, 50]), [50, 0])
  assert.deepEqual(buyRewardSplit([0, 0, 15]), [0, 0, 15])
  assert.equal(buyRewardSplit([5, 25]).reduce((a, b) => a + b, 0), 25)
})

test('流程：成员购桃 → 待结算 → 18:00 有效则进待领取 → 领取进 USDT 余额，不收费；无效则失效', () => {
  const now = Date.parse('2026-12-31T02:00:00Z')
  const me = '0x2222222222222222222222222222222222222222'
  const team = transition(createProduct(now, me, { balance: 100_000, usdt: 0 }), { type: 'demo-network' }, now).state
  const held = [{ id: 'held', stage: 'wukong', principal: 20_000, started: now - 3600e3, completed: 0, trainedDays: [0] }]
  let s = { ...team, contracts: held }
  for (let i = 0; i < 12 && !(s.pendingBuyRewards ?? []).some(x => x.amountCents > 0); i++) s = transition(s, { type: 'demo-buy-reward' }, now + i).state
  const pending = s.pendingBuyRewards ?? []
  assert.ok(pending.length > 0)
  const r = pending[0]
  assert.equal(r.amountCents, buyRewardCents(r.buyCents, r.diffRate))
  assert.equal(r.diffRate, Math.max(0, r.rate - r.belowRate))
  const at = Date.parse(r.settleAt)
  const total = pending.reduce((a, x) => a + x.amountCents, 0)
  // 18:00 有效：进待领取，不直接加余额
  const ok = transition(s, { type: 'tick' }, at).state
  assert.equal(ok.buyRewardUsdt, total); assert.equal(ok.usdt, s.usdt)
  assert.equal(ok.pendingBuyRewards.length, 0); assert.ok(ok.buyRewards.every(x => !x.voided && x.earnedAt))
  // 领取：全部进余额、不收费、记录一笔；不能重复领
  const claimed = transition(ok, { type: 'buy-reward-claim' }, at + 1000).state
  assert.equal(claimed.usdt, ok.usdt + total); assert.equal(claimed.buyRewardUsdt, 0); assert.equal(claimed.balance, ok.balance)
  assert.equal(claimed.records[0].kind, 'buy_reward_claim'); assert.equal(claimed.records[0].amountCents, total)
  assert.equal(transition(claimed, { type: 'buy-reward-claim' }, at + 2000).state, claimed)
  // 18:00 无效：按规则失效，只留记录
  const lost = transition({ ...s, contracts: [], entries: [] }, { type: 'tick' }, at).state
  assert.equal(lost.buyRewardUsdt ?? 0, 0); assert.ok(lost.buyRewards.every(x => x.voided))
  assert.ok(lost.notifications.some(n => n.title === '今日奖励已失效'))
})

test('18:00 结算按当时的有效用户算差额：下面失效的人不占比例，上面的人补到自己的比例', () => {
  // staging 的例子：5%（失效）→ 10%：上面的人拿满 10%
  assert.deepEqual(buyRewardSettleSplit([5, 10], [false, true]), [{ diff: 5, valid: false }, { diff: 10, valid: true }])
  // 规则页的例子：玄武失效 → 赤焰 30% − 20% = 10%，烈阳仍 20%
  assert.deepEqual(buyRewardSettleSplit([20, 30, 30, 50], [true, false, true, true]).map(x => x.diff), [20, 10, 10, 20])
  // 都有效时和原来的差额一样
  assert.deepEqual(buyRewardSettleSplit([20, 30, 40, 50], [true, true, true, true]).map(x => x.diff), buyRewardSplit([20, 30, 40, 50]))
})

test('演示：18:00 时按当时的部族重算——下面的成员变成无效，不占比例，比例按当时人数', () => {
  const now = Date.parse('2026-12-31T02:00:00Z')
  const me = '0x2222222222222222222222222222222222222222'
  const team = transition(createProduct(now, me, { balance: 100_000, usdt: 0 }), { type: 'demo-network' }, now).state
  const held = [{ id: 'held', stage: 'wukong', principal: 20_000, started: now - 3600e3, completed: 0, trainedDays: [0] }]
  let s = { ...team, contracts: held }
  for (let i = 0; i < 40 && !(s.pendingBuyRewards ?? []).some(x => x.below?.some(b => b.rate > 0)); i++) s = transition(s, { type: 'demo-buy-reward' }, now + i).state
  const r = s.pendingBuyRewards.find(x => x.below?.some(b => b.rate > 0))
  assert.ok(r, '需要一笔下面有人有比例的订单')
  const off = new Set(r.below.map(b => b.uid))
  const later = { ...s, pendingBuyRewards: [r], members: s.members.map(m => off.has(m.uid) ? { ...m, valid: false } : m) }
  const done = transition(later, { type: 'tick' }, Date.parse(r.settleAt)).state
  const got = done.buyRewards.find(x => x.id === r.id)
  // 比例按 18:00 那一刻自己的部族有效人数重新定档
  assert.equal(got.rate, buyRewardRate(later.members.filter(m => m.valid !== false).length))
  assert.equal(got.diffRate, got.rate); assert.equal(got.belowRate, 0)
  assert.equal(got.amountCents, buyRewardCents(r.buyCents, got.rate)); assert.equal(got.below, undefined)
})

test('团队奖励待领取拆成同行 / 部族；累计领取 Gas', () => {
  const { teamRewardParts, claimGasTotal } = require('../lib/profile-rules.ts')
  const recs = [
    { kind: 'companion', amountCents: 10_000 }, { kind: 'tribe', amountCents: 5_000 }, { kind: 'claim_fee', amountCents: -300 },
    { kind: 'reward_claim', amountCents: 20_000 }, { kind: 'companion', amountCents: 99_999 }, { kind: 'claim_fee', amountCents: -400 },
  ]
  assert.deepEqual(teamRewardParts(recs, 15_000), { companion: 10_000, tribe: 5_000 })
  assert.deepEqual(teamRewardParts(recs, 8_000), { companion: 8_000, tribe: 0 })
  assert.equal(claimGasTotal(recs), 700)
})
