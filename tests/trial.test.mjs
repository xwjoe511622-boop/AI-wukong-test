import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
// 体验版：必须在加载配置前打开
process.env.NEXT_PUBLIC_WUKONG_TRIAL = '1'
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { LEVELS, TRIAL_MODE } = require('../lib/game-data.ts')
const { RULES, DAY, quote } = require('../lib/cultivation-preview.ts')
const { roundFor, matchAt, resultAt } = require('../lib/summon-preview.ts')
const { createProduct, productTransition: transition, parseProduct, walletAddress } = require('../lib/product-state.ts')
const { uidOf } = require('../lib/wallet.ts')
const { COUNTERPARTY_DELAY_MS, PAYMENT_WINDOW_MS, nextMatchAfter } = require('../lib/trade.ts')
// 承接人完成支付结算后，传承人（模拟）确认到账，悟空入舍
const payAndEnter = (s, at) => transition(transition(s, { type: 'trade-pay', id: s.trades.find(t => t.role === 'payer' && t.status === 'awaiting_payment').id }, at).state, { type: 'tick' }, at + COUNTERPARTY_DELAY_MS).state
// 进洞府后当天修炼一次（体验版整个周期一次修炼）：修满才会进入传承
const trainOnce = (s, id, at) => transition(s, { type: 'cultivate', action: { type: 'train', ids: [id], accelerate: false, expected: RULES[s.contracts.find(c => c.id === id).stage].daily } }, at).state
const now = Date.parse('2026-09-19T10:00:00+08:00')
const initial = createProduct(now, '01234567-89ab-cdef-0123-456789abcdef')
const other = '0x' + 'ab'.repeat(20)

test('体验版：赠送 500 蟠桃和 5000 USDT、七阶段全部开放、时间加速为 1 天', () => {
  assert.equal(TRIAL_MODE, true)
  assert.equal(initial.balance, 50_000)
  assert.equal(initial.usdt, 500_000)
  assert.ok(LEVELS.every(l => l.isOpen && l.runDays === 1))
  assert.deepEqual(LEVELS.map(l => l.cycleDays), [1, 3, 5, 8, 11, 15, 20])
  assert.ok(Object.values(RULES).every(r => r.days === 1))
  // 不预置悟空和成员，也没有任何额外加速
  assert.equal(initial.contracts.length, 0)
  assert.equal(initial.members.length, 0)
  assert.equal(initial.offset, 0)
})
test('体验版没有秒级加速：召唤按钟点匹配，修炼后要等满真实的 1 天才能传承', () => {
  const round = roundFor('stone_spirit', now)
  const open = matchAt({ key: round.key, deadline: round.deadline })
  const pub = resultAt({ key: round.key, deadline: round.deadline })
  let s = transition(initial, { type: 'summon', action: { type: 'join', stage: 'stone_spirit', now } }, now).state
  assert.equal(s.offset, 0)
  assert.equal(transition(s, { type: 'tick' }, pub - 1).state.entries[0].status, 'waiting')
  s = transition(transition(s, { type: 'summon-cast', key: round.key }, open).state, { type: 'tick' }, pub).state
  // 打款期与正式版相同：1 小时
  assert.equal(s.trades[0].deadline - open, PAYMENT_WINDOW_MS)
  s = payAndEnter(s, pub)
  const c = s.contracts[0]
  assert.equal(s.offset, 0)
  s = trainOnce(s, c.id, pub + COUNTERPARTY_DELAY_MS + 1000)
  // 原周期 1 天结束后，等下一轮同阶段召唤匹配到承接人
  const matchTime = nextMatchAfter('stone_spirit', c.started + DAY)
  const almost = transition(s, { type: 'tick' }, matchTime - 1).state
  assert.equal(almost.trades.filter(t => t.role === 'receiver').length, 0)
  const done = transition(s, { type: 'tick' }, matchTime + COUNTERPARTY_DELAY_MS).state
  assert.notEqual(done.contracts[0].finishedAt, undefined)
  assert.equal(transition(s, { type: 'trial-summon', stage: 'stone_spirit' }, pub).state, s)
})
/** 第七阶段修炼值 5500 USDT 起，赠送的 5000 体验 USDT 不够；这两个流程测试先把余额补足 */
const rich = { ...initial, balance: 100_000, usdt: 1_000_000 }
test('赠送的 5000 体验 USDT 不够召唤第七阶段，第六阶段可以', () => {
  assert.equal(transition(initial, { type: 'summon', action: { type: 'join', stage: 'infinite_sage', now } }, now).state, initial)
  assert.equal(transition(initial, { type: 'summon', action: { type: 'join', stage: 'destiny_sage', now } }, now).state.entries.length, 1)
})
test('体验版：第七阶段召唤暂扣 100 蟠桃；进洞府后点一次修炼扣满整个周期的 200，一天后传承返 USDT', () => {
  const round = roundFor('infinite_sage', now)
  const open = matchAt({ key: round.key, deadline: round.deadline })
  const pub = resultAt({ key: round.key, deadline: round.deadline })
  let s = transition(rich, { type: 'summon', action: { type: 'join', stage: 'infinite_sage', now } }, now).state
  // 点召唤时只暂扣召唤蟠桃 100
  assert.equal(s.balance, rich.balance - 10_000)
  assert.equal(s.usdt, rich.usdt)
  s = transition(transition(s, { type: 'summon-cast', key: round.key }, open).state, { type: 'tick' }, pub).state
  assert.equal(s.usdt, rich.usdt)
  s = payAndEnter(s, pub)
  assert.equal(s.usdt, rich.usdt - 550_000)
  let c = s.contracts.find(item => item.id.startsWith('summon-'))
  // 体验版每只悟空只点一次修炼：这一次扣 10 × 20 = 200 蟠桃，算整个周期
  const at = pub + COUNTERPARTY_DELAY_MS + 1000
  assert.equal(quote([c], at, false).total, 20_000)
  s = transition(s, { type: 'cultivate', action: { type: 'train', ids: [c.id], accelerate: false, expected: 20_000 } }, at).state
  c = s.contracts.find(item => item.id === c.id)
  assert.equal(c.completed, 1)
  assert.equal(quote([c], at + 1000, false).items.length, 0)
  const end = nextMatchAfter('infinite_sage', pub + DAY) + COUNTERPARTY_DELAY_MS
  s = transition(parseProduct(JSON.stringify(s)), { type: 'tick' }, end).state
  s = transition(s, { type: 'cultivate', action: { type: 'claim', id: c.id } }, end).state
  assert.equal(s.usdt, rich.usdt - 550_000 + 550_000 + 137_500) // 传承不收平台手续费
  // 累计召唤奖励：到手的悟空修炼值累计满 5,000 USDT（这只 5,500），额外送 500 蟠桃，只送一次，弹窗看过就不再弹
  // Gas 费：利润 1,375 USDT 的 2% = 27.50，蟠桃够，扣蟠桃
  assert.equal(s.balance, rich.balance - 30_000 + 50_000 - 2_750)
  assert.equal(s.summonBonus.cents, 50_000)
  assert.equal(s.summonBonus.pending, true)
  assert.equal(s.records.filter(r => r.kind === 'summon_bonus').length, 1)
  const seen = transition(s, { type: 'ack-bonus' }, end).state
  assert.equal(seen.summonBonus.pending, undefined)
  assert.equal(seen.balance, s.balance)
  assert.equal(transition(seen, { type: 'ack-bonus' }, end).state, seen)
})
test('USDT 余额不足以打款，本轮结束（开启后 1 小时）判定违约：召唤蟠桃转给对方；第 2 次停召唤 48 小时、第 3 次起 72 小时；打款一次即解除并清零', () => {
  const round = roundFor('infinite_sage', now)
  const open = matchAt({ key: round.key, deadline: round.deadline })
  const pub = resultAt({ key: round.key, deadline: round.deadline })
  let s = transition(rich, { type: 'summon', action: { type: 'join', stage: 'infinite_sage', now } }, now).state
  s = transition(s, { type: 'transfer', currency: 'usdt', amountCents: 900_000, address: other }, now).state
  s = transition(transition(s, { type: 'summon-cast', key: round.key }, open).state, { type: 'tick' }, pub).state
  assert.equal(transition(s, { type: 'trade-pay', id: s.trades[0].id }, pub).state, s)
  s = transition(s, { type: 'tick' }, pub + PAYMENT_WINDOW_MS).state
  assert.equal(s.entries[0].status, 'forfeited')
  assert.equal(s.trades[0].status, 'overdue')
  assert.equal(s.contracts.length, rich.contracts.length)
  assert.equal(s.balance, rich.balance - 10_000)
  assert.equal(s.usdt, 100_000)
  assert.deepEqual(parseProduct(JSON.stringify(parseProduct(JSON.stringify(s)))), parseProduct(JSON.stringify(s)))
  // 第 1 次违约：召唤蟠桃转给对方，不停用
  const overdueAt = s.trades[0].deadline
  assert.equal(overdueAt, open + PAYMENT_WINDOW_MS)
  assert.equal(s.overdueCount, 1)
  assert.equal(s.bannedUntil, undefined)
  assert.match(s.records[0].description, /第 1 次违约/)
  const miss = (st, id, at) => transition({ ...st, trades: [{ ...st.trades[0], id, status: 'awaiting_payment', deadline: at }, ...st.trades.slice(1)] }, { type: 'tick' }, at).state
  // 第 2 次：停止召唤 48 小时；只停召唤，修炼照常
  s = miss(s, 't2', overdueAt)
  assert.equal(s.overdueCount, 2)
  assert.equal(s.bannedUntil, overdueAt + 48 * 3_600_000)
  assert.match(s.records[0].description, /第 2 次违约，暂停召唤 48 小时/); assert.match(s.records[0].description, /联系客服/)
  const held = { ...s, usdt: rich.usdt, contracts: [{ id: 'old', stage: 'stone_spirit', principal: 10_000, started: overdueAt - 1000, completed: 0 }] }
  const t1 = overdueAt + 60_000
  assert.notEqual(transition(held, { type: 'cultivate', action: { type: 'train', ids: ['old'], expected: quote(held.contracts, t1, false).total } }, t1).state, held)
  const again = transition(held, { type: 'summon', action: { type: 'join', stage: 'stone_spirit', now: t1 } }, t1)
  assert.equal(again.state, held)
  assert.match(again.message, /召唤已暂停/)
  // 第 3 次及以后：每次 72 小时
  let third = miss(s, 't3', overdueAt + 3_600_000)
  assert.equal(third.overdueCount, 3)
  assert.equal(third.bannedUntil, overdueAt + 3_600_000 + 72 * 3_600_000)
  const fourth = miss(third, 't4', overdueAt + 7_200_000)
  assert.equal(fourth.bannedUntil, overdueAt + 7_200_000 + 72 * 3_600_000)
  // 期满自动恢复召唤，但违约次数保留
  assert.equal(fourth.overdueCount, 4)
  // 停用期间完成一次打款：立即解除停用、违约次数清零
  const owed = { ...third, usdt: rich.usdt, trades: [{ ...third.trades[0], id: 'p5', status: 'awaiting_payment', deadline: overdueAt + 9e6 }, ...third.trades.slice(1)] }
  const paid = transition(owed, { type: 'trade-pay', id: 'p5' }, overdueAt + 8e6).state
  assert.equal(paid.overdueCount, 0)
  assert.equal(paid.bannedUntil, undefined)
  assert.equal(paid.notifications[0].title, '召唤已恢复')
  assert.notEqual(transition(paid, { type: 'summon', action: { type: 'join', stage: 'stone_spirit', now: overdueAt + 8e6 } }, overdueAt + 8e6).state, paid)
})
test('USDT 余额不足时不能提交召唤', () => {
  const poor = { ...initial, usdt: 100 }
  assert.equal(transition(poor, { type: 'summon', action: { type: 'join', stage: 'stone_spirit', now } }, now).state, poor)
})
test('蟠桃和 USDT 可以转出与接收，并分别记账', () => {
  let s = transition(initial, { type: 'transfer', currency: 'peach', amountCents: 5_000, address: other }, now).state
  assert.equal(s.balance, initial.balance - 5_000)
  s = transition(s, { type: 'transfer', currency: 'usdt', amountCents: 20_000, address: other }, now).state
  assert.equal(s.usdt, initial.usdt - 20_000)
  s = transition(s, { type: 'demo-receive', currency: 'peach', amountCents: 1_000 }, now).state
  s = transition(s, { type: 'demo-receive', currency: 'usdt', amountCents: 2_000 }, now).state
  assert.equal(s.balance, initial.balance - 4_000)
  assert.equal(s.usdt, initial.usdt - 18_000)
  assert.deepEqual(s.records.map(r => [r.kind, r.currency ?? 'peach', r.amountCents]), [['transfer_in', 'usdt', 2_000], ['transfer_in', 'peach', 1_000], ['transfer_out', 'usdt', -20_000], ['transfer_out', 'peach', -5_000]])
})
test('转出校验：地址格式、不能转给自己、不能超额、数量有效', () => {
  for (const action of [
    { type: 'transfer', currency: 'peach', amountCents: 100, address: 'abc' },
    { type: 'transfer', currency: 'peach', amountCents: 100, address: walletAddress(initial.playerId) },
    { type: 'transfer', currency: 'peach', amountCents: initial.balance + 1, address: other },
    { type: 'transfer', currency: 'usdt', amountCents: 0, address: other },
    { type: 'transfer', currency: 'usdt', amountCents: 1.5, address: other },
    { type: 'demo-receive', currency: 'usdt', amountCents: -1 },
  ]) assert.equal(transition(initial, action, now).state, initial)
  assert.match(walletAddress(initial.playerId), /^0x[0-9a-f]{40}$/)
})
test('预热期购买蟠桃：用充值进来的真实 USDT 买真实蟠桃，1蟠桃 = 1 USDT，分别记账；体验资产不动；没充值、USDT 不足或数量无效时不变', () => {
  // 没充值就买不了：体验 USDT 再多也不能拿来买
  assert.equal(transition(initial, { type: 'buy-peach', amountCents: 1_000 }, now).state, initial)
  const funded = transition(initial, { type: 'deposit', amountCents: 30_000, txHash: '0xbuy' }, now).state
  const s = transition(funded, { type: 'buy-peach', amountCents: 25_000 }, now + 1).state
  assert.equal(s.realPeach, 25_000)
  assert.equal(s.realUsdt, 30_000 - 25_000)
  assert.equal(s.balance, initial.balance)
  assert.equal(s.usdt, initial.usdt)
  assert.deepEqual(s.records.slice(0, 2).map(r => [r.kind, r.currency ?? 'peach', r.amountCents]), [['recharge', 'real', 25_000], ['buy_pay', 'real_usdt', -25_000]])
  assert.deepEqual(parseProduct(JSON.stringify(parseProduct(JSON.stringify(s)))), parseProduct(JSON.stringify(s)))
  for (const amountCents of [0, -5, 1.5, 30_001]) assert.equal(transition(funded, { type: 'buy-peach', amountCents }, now).state, funded)
  // 买来的真实蟠桃可以转账
  const team = transition(s, { type: 'demo-network' }, now + 1).state
  const sent = transition(team, { type: 'transfer-to', currency: 'real', amountCents: 5_000, to: require('../lib/wallet.ts').uidOf(team.members[0].uid) }, now + 2).state
  assert.equal(sent.realPeach, 20_000)
})
test('体验版只是时间加速：各阶段蟠桃消耗与正式版相同', () => {
  const { runCost } = require('../lib/game-data.ts')
  assert.deepEqual(LEVELS.map(runCost), [0.2, 1.4, 5, 13, 58, 125, 300])
  // 一次修炼扣满正式周期的修炼蟠桃；显示时按正式天数换算
  assert.deepEqual(LEVELS.map(l => RULES[l.id].daily), LEVELS.map(l => Math.round(l.perCycleCost * l.cycleDays * 100)))
  assert.deepEqual(LEVELS.map(l => RULES[l.id].dayFactor), [1, 3, 5, 8, 11, 15, 20])
  assert.equal(LEVELS[0].notes, undefined)
})
test('有效用户：未达标成员不产生奖励，自己未达标不能拿奖励，且都不补发', () => {
  const team = transition(initial, { type: 'demo-network' }, now).state
  assert.equal(team.members.length, 320)
  // 来源成员未达标
  const fromInvalid = transition(team, { type: 'demo-reward', generation: 1, invalid: true }, now)
  assert.equal(fromInvalid.state.rewards.length, 0)
  assert.equal(fromInvalid.state.usdt, team.usdt)
  assert.match(fromInvalid.message, /不产生奖励/)
  assert.equal(transition(fromInvalid.state, { type: 'demo-reward', generation: 1, invalid: true }, now).state, fromInvalid.state)
  // 自己未达标：本周期没召唤过、洞府里也没有悟空（蟠桃再多也不算）
  const poor = { ...team, balance: 1_000_000, contracts: [], entries: [] }
  const blocked = transition(poor, { type: 'demo-reward', generation: 1 }, now)
  assert.equal(blocked.state.rewards.length, 0)
  assert.equal(blocked.state.usdt, poor.usdt)
  assert.match(blocked.message, /无法获得/)
  // 洞府里有悟空即达标：同行奖励马上到账，部族奖励等 18:00
  const ok = transition({ ...team, balance: 0, contracts: [{ id: 'held', stage: 'wukong', principal: 20_000, started: now, completed: 0 }] }, { type: 'demo-reward', generation: 1 }, now).state
  assert.equal(ok.rewards.length, 1)
  assert.equal(ok.pendingRewards.length, 1)
  // 奖励发的是 USDT（一代 10%），不收 Gas 费
  assert.equal(ok.balance, 0)
  assert.equal(ok.usdt, team.usdt + 1_800)
})

test('我是传承人、承接人逾期未支付：对方的召唤蟠桃转给我，悟空次日优先匹配', () => {
  const round = roundFor('wukong', now)
  const open = matchAt({ key: round.key, deadline: round.deadline })
  const pub = resultAt({ key: round.key, deadline: round.deadline })
  let s = transition(initial, { type: 'summon', action: { type: 'join', stage: 'wukong', now } }, now).state
  s = transition(transition(s, { type: 'summon-cast', key: round.key }, open).state, { type: 'tick' }, pub).state
  s = payAndEnter(s, pub)
  const c = s.contracts.find(item => item.id.startsWith('summon-'))
  s = trainOnce(s, c.id, pub + COUNTERPARTY_DELAY_MS + 1000)
  const matched = nextMatchAfter('wukong', c.started + DAY)
  s = transition(s, { type: 'tick' }, matched + 1000).state
  const first = s.trades.find(t => t.contractId === c.id)
  assert.equal(first.status, 'awaiting_payment')
  const before = s.balance
  s = transition(s, { type: 'demo-counterparty-overdue', id: first.id }, matched + 3_600_000).state
  // 悟空阶段的召唤蟠桃是 2.5
  assert.equal(s.balance, before + 250)
  assert.equal(s.trades.find(t => t.id === first.id).status, 'overdue')
  assert.ok(s.records.some(r => r.kind === 'overdue_comp' && r.amountCents === 250))
  // 次日同阶段这一轮重新匹配到新的承接人，之后照常支付、确认
  const again = nextMatchAfter('wukong', matched + 3_600_000)
  assert.ok(again > matched)
  s = transition(parseProduct(JSON.stringify(s)), { type: 'tick' }, again + 1000).state
  const second = s.trades.find(t => t.contractId === c.id && t.status !== 'overdue')
  assert.ok(second && second.id !== first.id)
  s = transition(s, { type: 'tick' }, again + COUNTERPARTY_DELAY_MS + 1000).state
  assert.equal(s.trades.find(t => t.id === second.id).status, 'awaiting_confirm')
})

test('预热期：体验资产不能转账，真实蟠桃由团队转入后可以互转；充值进真实 USDT，购买的是体验蟠桃', () => {
  const to = '1111111'
  // 体验蟠桃、体验 USDT 都转不出去
  for (const [currency, why] of [['peach', /体验资产不能转账/], ['usdt', /USDT 不能转账/]]) {
    const r = transition(initial, { type: 'transfer-to', currency, amountCents: 100, to }, now)
    assert.equal(r.state, initial)
    assert.match(r.message, why)
  }
  // 没有真实蟠桃时转不了
  assert.equal(transition(initial, { type: 'transfer-to', currency: 'real', amountCents: 100, to }, now).state, initial)
  // 团队转入 120 真实蟠桃
  let s = transition(initial, { type: 'demo-receive', currency: 'real', amountCents: 12_000 }, now).state
  assert.equal(s.realPeach, 12_000)
  assert.equal(s.balance, initial.balance)
  // 还没有团队成员时，谁也转不了
  assert.match(transition(s, { type: 'transfer-to', currency: 'real', amountCents: 5_000, to }, now + 1).message, /暂时不能接收蟠桃/)
  s = transition(s, { type: 'demo-network' }, now).state
  const down = require('../lib/wallet.ts').uidOf(s.members.find(m => m.generation === 3).uid)
  // 只能往下转：不在自己团队里的地址转不了
  const outside = transition(s, { type: 'transfer-to', currency: 'real', amountCents: 5_000, to }, now + 1)
  assert.equal(outside.state, s)
  assert.match(outside.message, /暂时不能接收蟠桃/)
  // 只能是 10 的倍数
  for (const amountCents of [1_500, 5_050, 750, 100]) {
    const r = transition(s, { type: 'transfer-to', currency: 'real', amountCents, to: down }, now + 1)
    assert.equal(r.state, s)
    assert.match(r.message, /10 的倍数/)
  }
  assert.equal(transition(s, { type: 'transfer-to', currency: 'real', amountCents: 1_000, to: down }, now + 1).state.realPeach, s.realPeach - 1_000)
  // 转给下级（不限第几代）50 个
  s = transition(s, { type: 'transfer-to', currency: 'real', amountCents: 5_000, to: down }, now + 1).state
  assert.equal(s.realPeach, 7_000)
  assert.equal(s.balance, initial.balance)
  assert.equal(s.usdt, initial.usdt)
  assert.deepEqual(s.records.slice(0, 2).map(r => [r.kind, r.amountCents, r.currency]), [['transfer_out', -5_000, 'real'], ['transfer_in', 12_000, 'real']])
  assert.equal(parseProduct(JSON.stringify(s)).realPeach, 7_000)
  // 充值进来的是真实 USDT，体验 USDT 不变；真实 USDT 不能转账
  const dep = transition(s, { type: 'deposit', amountCents: 1_000, txHash: '0xabc' }, now).state
  assert.equal(dep.realUsdt, 1_000)
  assert.equal(dep.usdt, s.usdt)
  assert.equal(dep.records[0].currency, 'real_usdt')
  assert.equal(transition(dep, { type: 'transfer-to', currency: 'real_usdt', amountCents: 500, to }, now).state, dep)
  // 购买蟠桃：真实 USDT 换真实蟠桃，体验蟠桃和体验 USDT 不变
  const bought = transition(dep, { type: 'buy-peach', amountCents: 1_000 }, now + 2).state
  assert.equal(bought.realPeach, 7_000 + 1_000)
  assert.equal(bought.realUsdt, 0)
  assert.equal(bought.balance, s.balance)
  assert.equal(bought.usdt, s.usdt)
})

test('修炼后悟空会说一句话；召唤者回一个字只改它的脾气，不动蟠桃和 USDT', () => {
  const { speech, temper, prior } = require('../lib/wukong-voice.ts')
  const round = roundFor('wukong', now)
  const open = matchAt({ key: round.key, deadline: round.deadline })
  const pub = resultAt({ key: round.key, deadline: round.deadline })
  let s = transition(initial, { type: 'summon', action: { type: 'join', stage: 'wukong', now } }, now).state
  s = transition(transition(s, { type: 'summon-cast', key: round.key }, open).state, { type: 'tick' }, pub).state
  s = payAndEnter(s, pub)
  let c = s.contracts.find(item => item.id.startsWith('summon-'))
  // 还没修炼：不说话，也回不了
  assert.equal(speech(c, 0), null)
  assert.equal(transition(s, { type: 'cultivate', action: { type: 'answer', id: c.id, day: 0, pick: 0 } }, pub).state, s)
  const at = pub + COUNTERPARTY_DELAY_MS + 5_000
  s = transition(s, { type: 'cultivate', action: { type: 'train', ids: [c.id], accelerate: false, expected: RULES.wukong.daily } }, at).state
  c = s.contracts.find(item => item.id === c.id)
  const said = speech(c, 0)
  assert.ok(said.line[0] && said.line[1])
  // 第一天一定会问一句，有两个字可选；同一只悟空同一天说的话固定不变
  assert.equal(said.question.options.length, 2)
  assert.equal(said.answer, null)
  assert.deepEqual(speech(c, 0), said)
  const before = temper(c)
  const answered = transition(s, { type: 'cultivate', action: { type: 'answer', id: c.id, day: 0, pick: 1 } }, at + 1).state
  const next = answered.contracts.find(item => item.id === c.id)
  assert.equal(next.answers[0], 1)
  assert.equal(answered.balance, s.balance)
  assert.equal(answered.usdt, s.usdt)
  assert.equal(answered.records.length, s.records.length)
  assert.equal(speech(next, 0).answer, 1)
  assert.ok(speech(next, 0).reply[0])
  // 选第二个字：那一项 −1；另一项不变
  const after = temper(next)
  assert.equal(after.bold + after.kind, before.bold + before.kind - 1)
  // 回过就不能改
  assert.equal(transition(answered, { type: 'cultivate', action: { type: 'answer', id: c.id, day: 0, pick: 0 } }, at + 2).state, answered)
  assert.ok(prior(c).keepers >= 0 && prior(c).keepers <= 3)
  assert.equal(parseProduct(JSON.stringify(answered)).contracts.find(item => item.id === c.id).answers[0], 1)
})
test('旧存档里测试留下的真实蟠桃清零一次；清过之后新得到的真实蟠桃照常保留', () => {
  const funded = transition(initial, { type: 'demo-receive', currency: 'real', amountCents: 10_000 }, now).state
  const old = JSON.parse(JSON.stringify(funded)); delete old.realCleared
  const cleared = parseProduct(JSON.stringify(old))
  assert.equal(cleared.realPeach ?? 0, 0)
  assert.equal(cleared.balance, funded.balance)
  assert.equal(cleared.usdt, funded.usdt)
  const again = transition(cleared, { type: 'demo-receive', currency: 'real', amountCents: 500 }, now + 1).state
  assert.equal(parseProduct(JSON.stringify(again)).realPeach, 500)
})

test('预热期：体验 USDT 可以 1 比 1 买体验蟠桃，不动真实资产', () => {
  const s = transition(initial, { type: 'buy-peach', amountCents: 2_000, source: 'trial' }, now).state
  assert.equal(s.usdt, initial.usdt - 2_000)
  assert.equal(s.balance, initial.balance + 2_000)
  assert.equal(s.realUsdt ?? 0, initial.realUsdt ?? 0)
  assert.equal(transition(initial, { type: 'buy-peach', amountCents: initial.usdt + 1, source: 'trial' }, now).state, initial)
})
