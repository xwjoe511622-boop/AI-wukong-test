import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { LEVELS } = require('../lib/game-data.ts')
const { RULES, DAY, quote, delaySlots, penaltyCents } = require('../lib/cultivation-preview.ts')
const { roundFor, matchAt, resultAt } = require('../lib/summon-preview.ts')
const { createProduct, productTransition: transition, parseProduct, walletAddress } = require('../lib/product-state.ts')
const { uidOf } = require('../lib/wallet.ts')
const { COUNTERPARTY_DELAY_MS, PAYMENT_WINDOW_MS, nextMatchAfter } = require('../lib/trade.ts')
const { invalidReasons } = require('../lib/valid-user.ts')
// 承接人完成支付结算后，传承人（模拟）确认到账，悟空入舍
const payAndEnter = (s, at) => transition(transition(s, { type: 'trade-pay', id: s.trades.find(t => t.role === 'payer' && t.status === 'awaiting_payment').id }, at).state, { type: 'tick' }, at + COUNTERPARTY_DELAY_MS).state
// 进洞府后修炼一次（石灵周期 1 天，修一次就满）：修满才会进入传承
const trainOnce = (s, id, at) => transition(s, { type: 'cultivate', action: { type: 'train', ids: [id], accelerate: false, expected: RULES[s.contracts.find(c => c.id === id).stage].daily } }, at).state
const now = Date.parse('2026-09-19T10:00:00+08:00')
const initial = createProduct(now, '01234567-89ab-cdef-0123-456789abcdef', { balance: 50_000, usdt: 500_000 })
const other = '0x' + 'ab'.repeat(20)
const rich = { ...initial, balance: 100_000, usdt: 1_000_000 }

test('USDT 余额不足以打款，本轮结束（开启后 1 小时）判定逾期：召唤蟠桃转给对方；第 2 次暂停 48 小时、第 3 次需联系客服；打款成功次数清零，但暂停不提前解除；暂停期间漏修照收延期罚款', () => {
  const round = roundFor('great_sage', now)
  const open = matchAt({ key: round.key, deadline: round.deadline })
  const pub = resultAt({ key: round.key, deadline: round.deadline })
  let s = transition(rich, { type: 'summon', action: { type: 'join', stage: 'great_sage', now } }, now).state
  s = transition(s, { type: 'transfer', currency: 'usdt', amountCents: 900_000, address: other }, now).state
  s = transition(transition(s, { type: 'summon-cast', key: round.key }, open).state, { type: 'tick' }, pub).state
  assert.equal(transition(s, { type: 'trade-pay', id: s.trades[0].id }, pub).state, s)
  s = transition(s, { type: 'tick' }, pub + PAYMENT_WINDOW_MS).state
  assert.equal(s.entries[0].status, 'forfeited')
  assert.equal(s.trades[0].status, 'overdue')
  assert.equal(s.contracts.length, rich.contracts.length)
  assert.equal(s.balance, rich.balance - 2_500)
  assert.equal(s.usdt, 100_000)
  assert.deepEqual(parseProduct(JSON.stringify(parseProduct(JSON.stringify(s)))), parseProduct(JSON.stringify(s)))
  // 第 1 次违约：召唤蟠桃转给对方，不停用
  const overdueAt = s.trades[0].deadline
  assert.equal(overdueAt, open + PAYMENT_WINDOW_MS)
  assert.equal(s.overdueCount, 1)
  assert.equal(s.bannedUntil, undefined)
  assert.match(s.records[0].description, /第 1 次打款逾期。成功付款一笔才能恢复有效用户/)
  const miss = (st, id, at) => transition({ ...st, trades: [{ ...st.trades[0], id, status: 'awaiting_payment', deadline: at }, ...st.trades.slice(1)] }, { type: 'tick' }, at).state
  // 第 2 次：召唤和修炼一起暂停 48 小时；洞府里还没修满的悟空记下暂停时段，暂停期间漏修只延期、不收延期罚款
  s = miss({ ...s, contracts: [{ id: 'old', stage: 'stone_spirit', principal: 10_000, started: overdueAt - 1000, completed: 0 }] }, 't2', overdueAt)
  assert.equal(s.overdueCount, 2)
  assert.equal(s.bannedUntil, overdueAt + 48 * 3_600_000)
  assert.match(s.records[0].description, /第 2 次打款逾期，召唤和修炼暂停 48 小时/); assert.match(s.notifications[0].body, /暂停 48 小时/)
  assert.deepEqual(s.contracts[0].pauses, [{ from: overdueAt, to: overdueAt + 48 * 3_600_000 }])
  const held = { ...s, usdt: rich.usdt }
  const t1 = overdueAt + 60_000
  const blocked = transition(held, { type: 'cultivate', action: { type: 'train', ids: ['old'], expected: quote(held.contracts, t1, false).total } }, t1)
  assert.equal(blocked.state, held); assert.match(blocked.message, /面壁中/)
  // 暂停结束后再修：暂停期间漏掉的天也算漏修，延期并照收延期罚款
  const after = overdueAt + 49 * 3_600_000
  const trained = transition(held, { type: 'cultivate', action: { type: 'train', ids: ['old'], expected: quote(held.contracts, after, false).total } }, after).state
  const late = delaySlots(trained.contracts[0], after)
  assert.ok(late >= 2); assert.equal(penaltyCents(trained.contracts[0], after), late * RULES[trained.contracts[0].stage].daily)
  const again = transition(held, { type: 'summon', action: { type: 'join', stage: 'stone_spirit', now: t1 } }, t1)
  assert.equal(again.state, held)
  assert.match(again.message, /面壁中/)
  // 第 3 次：需联系客服
  let third = miss(s, 't3', overdueAt + 3_600_000)
  assert.equal(third.overdueCount, 3)
  assert.equal(third.needSupport, 'overdue')
  assert.match(third.notifications[0].body, /请联系客服恢复/)
  assert.match(transition(third, { type: 'summon', action: { type: 'join', stage: 'stone_spirit', now: overdueAt + 4e6 } }, overdueAt + 4e6).message, /联系客服/)
  // 打款成功：次数清零；暂停不提前解除
  const owed = { ...s, usdt: rich.usdt, trades: [{ ...s.trades[0], id: 'p5', status: 'awaiting_payment', deadline: overdueAt + 9e6 }, ...s.trades.slice(1)] }
  const paid = transition(owed, { type: 'trade-pay', id: 'p5' }, overdueAt + 8e6).state
  assert.equal(paid.overdueCount, 0)
  assert.equal(paid.bannedUntil, s.bannedUntil)
  assert.equal(paid.notifications[0].title, '违规次数已清零')
  assert.equal(transition(paid, { type: 'summon', action: { type: 'join', stage: 'stone_spirit', now: overdueAt + 4 * 3_600_000 } }, overdueAt + 4 * 3_600_000).state, paid)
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
test('各阶段蟠桃消耗', () => {
  const { runCost } = require('../lib/game-data.ts')
  assert.deepEqual(LEVELS.map(runCost), [0.2, 1.4, 5, 13, 58, 125, 300])
  assert.equal(LEVELS[0].notes, undefined)
})
test('有效用户：同行者是否有效不影响奖励；只在 18:00 看自己，那时无效就按规则失效', () => {
  const team = transition(initial, { type: 'demo-network' }, now).state
  assert.equal(team.members.length, 320)
  // 来源成员未达标：照样产生奖励，等 18:00 结算
  const held = [{ id: 'held', stage: 'wukong', principal: 20_000, started: now, completed: 0 }]
  const fromInvalid = transition({ ...team, contracts: held }, { type: 'demo-reward', generation: 1, invalid: true }, now)
  assert.ok(fromInvalid.state.pendingRewards.length > 0)
  assert.equal(transition(fromInvalid.state, { type: 'demo-reward', generation: 1, invalid: true }, now).state, fromInvalid.state)
  // 传承那一刻自己无效：不当场作废，也先记待结算
  const poor = { ...team, balance: 1_000_000, contracts: [], entries: [] }
  const queued = transition(poor, { type: 'demo-reward', generation: 1 }, now).state
  assert.equal(queued.pendingRewards.length, 2)
  const at = Date.parse(queued.pendingRewards[0].settleAt)
  // 18:00 前成为有效用户：照常进待领取
  const fixed = transition({ ...queued, contracts: held }, { type: 'tick' }, at).state
  assert.equal(fixed.rewards.filter(r => r.voided).length, 0)
  assert.ok((fixed.rewardUsdt ?? 0) > (poor.rewardUsdt ?? 0))
  // 18:00 时仍无效：按规则失效，只留记录
  const lost = transition(queued, { type: 'tick' }, at).state
  assert.equal(lost.rewards.filter(r => r.voided).length, 2)
  assert.equal(lost.rewardUsdt ?? 0, poor.rewardUsdt ?? 0)
  assert.ok(lost.notifications.some(n => n.title === '今日团队奖励已失效'))
  // 洞府里有悟空即达标：同行奖励、部族奖励都等 18:00 结算，那时仍有效才进待领取
  const ok = transition({ ...team, balance: 0, contracts: [{ id: 'held', stage: 'wukong', principal: 20_000, started: now, completed: 0 }] }, { type: 'demo-reward', generation: 1 }, now).state
  assert.equal(ok.rewards.length, 0)
  assert.equal(ok.pendingRewards.length, 2)
  const paid = transition(ok, { type: 'tick' }, Date.parse(ok.pendingRewards[0].settleAt)).state
  // 奖励发的是 USDT（一代 10% + 部族），产生时不收 Gas 费
  assert.equal(paid.balance, 0)
  assert.equal(paid.usdt, team.usdt); assert.equal(paid.rewardUsdt, 4_500)
})

test('我是传承人、承接人逾期未支付：对方的召唤蟠桃转给我，悟空次日优先匹配', () => {
  const round = roundFor('stone_spirit', now)
  const open = matchAt({ key: round.key, deadline: round.deadline })
  const pub = resultAt({ key: round.key, deadline: round.deadline })
  let s = transition(initial, { type: 'summon', action: { type: 'join', stage: 'stone_spirit', now } }, now).state
  s = transition(transition(s, { type: 'summon-cast', key: round.key }, open).state, { type: 'tick' }, pub).state
  s = payAndEnter(s, pub)
  const c = s.contracts.find(item => item.id.startsWith('summon-'))
  s = trainOnce(s, c.id, pub + COUNTERPARTY_DELAY_MS + 1000)
  const matched = nextMatchAfter('stone_spirit', c.started + DAY)
  s = transition(s, { type: 'tick' }, matched + 1000).state
  const first = s.trades.find(t => t.contractId === c.id)
  assert.equal(first.status, 'awaiting_payment')
  const before = s.balance
  s = transition(s, { type: 'demo-counterparty-overdue', id: first.id }, matched + 3_600_000).state
  // 石灵阶段的召唤蟠桃是 0.1
  assert.equal(s.balance, before + 10)
  assert.equal(s.trades.find(t => t.id === first.id).status, 'overdue')
  assert.ok(s.records.some(r => r.kind === 'overdue_comp' && r.amountCents === 10))
  // 次日同阶段这一轮重新匹配到新的承接人，之后照常支付、确认
  const again = nextMatchAfter('stone_spirit', matched + 3_600_000)
  assert.ok(again > matched)
  s = transition(parseProduct(JSON.stringify(s)), { type: 'tick' }, again + 1000).state
  const second = s.trades.find(t => t.contractId === c.id && t.status !== 'overdue')
  assert.ok(second && second.id !== first.id)
  s = transition(s, { type: 'tick' }, again + COUNTERPARTY_DELAY_MS + 1000).state
  assert.equal(s.trades.find(t => t.id === second.id).status, 'awaiting_confirm')
})

test('修炼后悟空会说一句话；召唤者回一个字只改它的脾气，不动蟠桃和 USDT', () => {
  const { speech, temper, prior } = require('../lib/wukong-voice.ts')
  const round = roundFor('stone_spirit', now)
  const open = matchAt({ key: round.key, deadline: round.deadline })
  const pub = resultAt({ key: round.key, deadline: round.deadline })
  let s = transition(initial, { type: 'summon', action: { type: 'join', stage: 'stone_spirit', now } }, now).state
  s = transition(transition(s, { type: 'summon-cast', key: round.key }, open).state, { type: 'tick' }, pub).state
  s = payAndEnter(s, pub)
  let c = s.contracts.find(item => item.id.startsWith('summon-'))
  // 还没修炼：不说话，也回不了
  assert.equal(speech(c, 0), null)
  assert.equal(transition(s, { type: 'cultivate', action: { type: 'answer', id: c.id, day: 0, pick: 0 } }, pub).state, s)
  const at = pub + COUNTERPARTY_DELAY_MS + 5_000
  s = transition(s, { type: 'cultivate', action: { type: 'train', ids: [c.id], accelerate: false, expected: RULES.stone_spirit.daily } }, at).state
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

test('未确认召唤单独计次：第 1、2 次警告，第 3 次需联系客服；下一轮确认召唤清零；和逾期分开算；未修炼不算违规', () => {
  const missOnce = (st, i) => {
    const t = now + i * 2 * 86_400_000
    const round = roundFor('stone_spirit', t)
    let x = transition(st, { type: 'summon', action: { type: 'join', stage: 'stone_spirit', now: t } }, t).state
    return transition(x, { type: 'tick' }, resultAt({ key: round.key, deadline: round.deadline })).state
  }
  // 已有 1 次逾期：不影响未确认的次数
  const start = { ...rich, contracts: [], overdueCount: 1 }
  let s = missOnce(start, 0)
  assert.equal(s.missedCount, 1); assert.equal(s.overdueCount, 1); assert.equal(s.bannedUntil, undefined)
  s = missOnce(s, 1)
  assert.equal(s.missedCount, 2); assert.equal(s.bannedUntil, undefined)
  assert.match(s.notifications.find(n => n.id.startsWith('missed-')).body, /目前仍可正常召唤和修炼。下一轮确认召唤即清零/)
  // 确认召唤：恢复有效，未确认次数清零，逾期次数不变
  const t = now + 4 * 86_400_000, round = roundFor('stone_spirit', t)
  let ok = transition(s, { type: 'summon', action: { type: 'join', stage: 'stone_spirit', now: t } }, t).state
  ok = transition(ok, { type: 'summon-cast', key: round.key }, matchAt({ key: round.key, deadline: round.deadline })).state
  assert.equal(ok.missedCount, 0); assert.equal(ok.overdueCount, 1)
  assert.ok(ok.notifications.some(n => n.title === '未确认次数已清零'))
  // 漏修：只会变成无效用户，不算违规、不暂停
  const c = { id: 'lazy', stage: 'wukong', principal: 10_000, started: t, completed: 0 }
  const lazy = transition({ ...s, contracts: [c] }, { type: 'tick' }, t + DAY + 1000).state
  assert.equal(lazy.missedCount, 2); assert.equal(lazy.bannedUntil, undefined)
  assert.ok(invalidReasons(lazy.entries, lazy.contracts, t + DAY + 1000, lazy.trades).includes('untrained'))
  // 第 3 次未确认：需联系客服
  const third = missOnce(s, 3)
  assert.equal(third.missedCount, 3); assert.equal(third.needSupport, 'missed'); assert.ok(third.bannedUntil > 0)
})
