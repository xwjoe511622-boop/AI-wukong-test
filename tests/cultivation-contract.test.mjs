import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { DAY, due, quote, transition, endsAt, phase, RULES, custodyQuote, custodySlots, settlement, liveCents, profitAfter, isPreview } = require('../lib/cultivation-preview.ts')
const { createProduct, productTransition } = require('../lib/product-state.ts')
const { COUNTERPARTY_DELAY_MS, nextMatchAfter } = require('../lib/trade.ts')
const now = Date.UTC(2026, 8, 19)
const pending = { id: 'pending', stage: 'wukong', principal: 50000, started: now - DAY, completed: 0 }
const makeState = () => ({ version: 2, balance: 10000, contracts: [pending], history: [] })

test('每天只能修炼当天那一次，消耗0.5蟠桃，漏掉的昨天不能补', () => {
  assert.equal(due(pending, now), 1)
  assert.equal(quote([pending], now, false).total, 50)
  const next = transition(makeState(), { type: 'train', ids: [pending.id], accelerate: false, expected: 50 }, now).state
  assert.equal(next.contracts[0].completed, 1)
  assert.deepEqual(next.contracts[0].trainedDays, [1])
  assert.equal(next.balance, 9950)
})
test('契约功能已取消：契约操作不可用，不扣蟠桃', () => {
  const product = { ...createProduct(now, '1234567890abcdef', { balance: 100_000, usdt: 1_000_000, starters: true }), contracts: [pending], history: [] }
  const result = productTransition(product, { type: 'cultivate', action: { type: 'contract', id: pending.id } }, now)
  assert.equal(result.state, product)
  assert.equal(result.message, '当前操作不可用。')
})
test('周期结束后不能再补修炼，直接进入传承；承接人支付前不能领取', () => {
  const late = endsAt(pending)
  let product = { ...createProduct(now, '1234567890abcdef', { balance: 100_000, usdt: 1_000_000, starters: true }), contracts: [pending], history: [] }
  assert.equal(phase(pending, late), '传承中')
  assert.equal(productTransition(product, { type: 'cultivate', action: { type: 'train', ids: [pending.id], accelerate: false, expected: 50 } }, late).state, product)
  assert.equal(productTransition(product, { type: 'cultivate', action: { type: 'claim', id: pending.id } }, late).state, product)
  // 等下一轮同阶段召唤匹配到承接人，承接人支付后变为传承完成（待确认收款）；一天没修炼，按原修炼值支付
  const paidAt = nextMatchAfter('wukong', late) + COUNTERPARTY_DELAY_MS
  product = productTransition(product, { type: 'tick' }, paidAt - 1).state
  assert.equal(phase(product.contracts[0], paidAt - 1), '传承中')
  product = productTransition(product, { type: 'tick' }, paidAt).state
  assert.equal(phase(product.contracts[0], paidAt), '传承完成')
  assert.equal(product.trades.find(t => t.contractId === pending.id).amountCents, pending.principal)
})
test('批量报价只算现在能修炼的悟空，无额外费', () => {
  const second = { ...pending, id: 'trained', completed: 1, trainedDays: [1] }
  const q = quote([pending, second], now, false)
  assert.equal(q.items.length, 1)
  assert.equal(q.fee, 0)
  assert.equal(q.total, 50)
})
test('修炼台的展示：点过的天才发光、才涨修炼值，漏掉的天如实记下', () => {
  const { progress, journal, liveValue, RULES } = require('../lib/cultivation-preview.ts')
  const total = RULES.wukong.cycleDays
  const c = { id: 'manual', stage: 'wukong', principal: 20000, started: now, completed: 0, trainedDays: [] }
  const span = RULES.wukong.days * DAY
  assert.equal(progress(c, now).day, 1)
  assert.equal(progress(c, now + span).done, true)
  assert.equal(journal(c, now).length, 1)
  assert.equal(journal(c, now)[0].text, '等待修炼')
  assert.equal(journal(c, now + span).length, total)
  assert.ok(journal(c, now + span).every(n => n.missed))
  // 一天没点：修炼值不涨
  assert.equal(liveValue(c, now + span), 200)
  // 只点了第一天：涨 1/5 的修炼加成，当天内逐渐累积
  const one = { ...c, completed: 1, trainedDays: [0] }
  assert.ok(liveValue(one, now + DAY / 2) > 200 && liveValue(one, now + DAY / 2) < liveValue(one, now + DAY))
  assert.ok(Math.abs(liveValue(one, now + span) - 200 * (1 + RULES.wukong.gain / 100 / 5)) < 1e-9)
  assert.equal(journal(one, now + span).filter(n => !n.missed).length, 1)
})

test('修炼值算得清：每天涨的数加起来 = 期满的修炼增长 = 传承结算，一分不差（含除不尽和漏修的情况）', () => {
  const { RULES, liveCents, settlement } = require('../lib/cultivation-preview.ts')
  const { LEVELS } = require('../lib/game-data.ts')
  for (const level of LEVELS) for (const usd of [level.cultivationMin, level.cultivationMax, level.cultivationMin + 7.77]) {
    const days = RULES[level.id].days, principal = Math.round(usd * 100)
    // 每天都修炼：逐天看当天结束时的修炼值
    let c = { id: 'x', stage: level.id, principal, started: now, completed: 0, trainedDays: [] }, previous = principal, sum = 0
    for (let d = 0; d < days; d++) {
      c = { ...c, completed: c.completed + 1, trainedDays: [...c.trainedDays, d] }
      const atEnd = liveCents(c, now + (d + 1) * DAY)
      assert.ok(Number.isInteger(atEnd) && atEnd >= previous)
      sum += atEnd - previous; previous = atEnd
    }
    const full = settlement(c)
    assert.equal(sum, full.profit)
    assert.equal(previous, principal + full.profit)
    assert.equal(full.received, principal + full.profit - full.fee)
    // 隔天漏修：期满的修炼值仍然等于结算
    const kept = Array.from({ length: days }, (_, d) => d).filter(d => d % 2 === 0)
    const partial = { id: 'y', stage: level.id, principal, started: now, completed: kept.length, trainedDays: kept }
    assert.equal(liveCents(partial, now + days * DAY), principal + settlement(partial).profit)
  }
  // 齐天大圣 1200、15%、11 天：180 ÷ 11 除不尽，每天 16.36 或 16.37，合计正好 180.00
  if (RULES.great_sage.days === 11) {
    let c = { id: 'z', stage: 'great_sage', principal: 120000, started: now, completed: 0, trainedDays: [] }, previous = 120000
    const daily = []
    for (let d = 0; d < 11; d++) { c = { ...c, completed: d + 1, trainedDays: [...c.trainedDays, d] }; const v = liveCents(c, now + (d + 1) * DAY); daily.push(v - previous); previous = v }
    assert.ok(daily.every(x => x === 1636 || x === 1637))
    assert.equal(daily.reduce((a, b) => a + b, 0), 18000)
  }
})
// AI 托管修炼只在正式周期（一只悟空要修炼多天）里有意义；体验版把整个周期压成一次修炼，没有托管
const multiDay = RULES.great_sage.days > 1
test('AI 托管修炼：余下天数的蟠桃一次扣完，之后每天自动算加成；只要托管过，托管费按全部修炼增长收 5%（不管之前自己修了几天），结算时扣；传承不收平台手续费', { skip: !multiDay }, () => {
  const days = RULES.great_sage.days, daily = RULES.great_sage.daily
  // 第 4 天（序号 3）：前 3 天里修了 2 天、漏了 1 天，今天还没修
  const c = { id: 'gs', stage: 'great_sage', principal: 120000, started: now - DAY * 3.5, completed: 2, trainedDays: [0, 2] }
  const state = { version: 2, balance: 100000, contracts: [c], history: [] }
  const q = custodyQuote(c, now)
  assert.deepEqual(q.slots, Array.from({ length: days - 3 }, (_, i) => i + 3))
  assert.equal(q.cost, (days - 3) * daily)
  assert.equal(q.growth, profitAfter(c, 2 + days - 3))
  assert.equal(q.fee, Math.round(q.growth * 5 / 100))
  // 报价不对、蟠桃不够：不动
  assert.equal(transition(state, { type: 'custody', id: c.id, expected: q.cost + 1 }, now).state, state)
  assert.equal(transition({ ...state, balance: q.cost - 1 }, { type: 'custody', id: c.id, expected: q.cost }, now).state.contracts[0], c)
  const next = transition(state, { type: 'custody', id: c.id, expected: q.cost }, now).state
  const k = next.contracts[0]
  assert.equal(next.balance, state.balance - q.cost)
  assert.equal(k.completed, days - 1)                 // 漏掉的那天不补
  assert.deepEqual(k.custodyDays, q.slots)
  assert.ok(isPreview(next))
  // 托管后今天和以后都不用再点；不能重复托管
  assert.equal(due(k, now), 0)
  assert.equal(due(k, now + DAY * 2), 0)
  assert.deepEqual(custodySlots(k, now), [])
  assert.equal(transition(next, { type: 'custody', id: c.id, expected: 0 }, now).state, next)
  // 修炼值照常一天天涨：还没到的天不提前算
  assert.ok(liveCents(k, now + DAY) < liveCents(k, now + DAY * 3))
  assert.equal(liveCents(k, endsAt(k)), k.principal + profitAfter(k, days - 1))
  // 结算：没有平台手续费，托管费按全部增长；和托管时的报价一分不差
  const s = settlement(k)
  assert.equal(s.profit, profitAfter(k, days - 1))
  assert.equal(s.fee, 0)
  assert.equal(s.custodyFee, Math.round(s.profit * 5 / 100))
  assert.equal(s.custodyFee, q.fee)
  assert.equal(s.received, k.principal + s.profit - s.fee - s.custodyFee)
  // 没托管的悟空没有托管费
  assert.equal(settlement({ ...c, completed: days, trainedDays: undefined }).custodyFee, 0)
})
test('AI 托管修炼：今天已修炼时只托管明天起的天数；最后一天已修或周期结束后没有可托管的', { skip: !multiDay }, () => {
  const days = RULES.great_sage.days
  const c = { id: 'gs2', stage: 'great_sage', principal: 120000, started: now - DAY * 0.5, completed: 1, trainedDays: [0] }
  assert.deepEqual(custodySlots(c, now), Array.from({ length: days - 1 }, (_, i) => i + 1))
  assert.deepEqual(custodySlots({ ...c, started: now - DAY * (days - 0.5), completed: 1, trainedDays: [days - 1] }, now), [])
  assert.deepEqual(custodySlots(c, endsAt(c)), [])
})
test('只修炼一天的悟空没有 AI 托管', () => {
  const stone = { id: 'st', stage: 'stone_spirit', principal: 10000, started: now - DAY * 0.2, completed: 0 }
  assert.deepEqual(custodySlots(stone, now), [])
  const state = { version: 2, balance: 100000, contracts: [stone], history: [] }
  const r = transition(state, { type: 'custody', id: stone.id, expected: 0 }, now)
  assert.equal(r.state, state)
  assert.match(r.message, /不需要托管/)
})
