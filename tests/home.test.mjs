import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { currentSummon, realmStatus, dailyTodos: dailyTodosAll } = require('../lib/home.ts')
// 固定四行的测试：先不看「有效用户」提醒（另有测试）
const dailyTodos = (s, t) => dailyTodosAll(s, t).filter(r => r.kind !== 'valid')
const { createProduct, productTransition: transition } = require('../lib/product-state.ts')
const at = time => Date.parse(`2026-09-19T${time}:00+08:00`)
const initial = createProduct(at('09:00'), '01234567-89ab-cdef-0123-456789abcdef', { balance: 100_000, usdt: 1_000_000 })
const reserve = (s, stage, time) => transition(s, { type: 'summon', action: { type: 'join', stage, now: at(time) } }, at(time)).state

test('11:00 之前：即将召唤石灵；10:50 后不能再参与它，提示下一个可召唤的', () => {
  const early = currentSummon([], at('09:00'))
  assert.equal(early.kind, 'upcoming'); assert.equal(early.stage, 'stone_spirit'); assert.equal(early.until, at('11:00')); assert.equal(early.mine, 'none'); assert.equal(early.canReserve, true)
  const cut = currentSummon([], at('10:52'))
  assert.equal(cut.stage, 'stone_spirit'); assert.equal(cut.canReserve, false); assert.equal(cut.nextBookable, 'spirit_monkey')
})
test('召唤周期内：显示此刻轮到的仙境，以及我有没有参与', () => {
  const stone = currentSummon([], at('11:20'))
  assert.equal(stone.kind, 'live'); assert.equal(stone.stage, 'stone_spirit'); assert.equal(stone.until, at('12:00')); assert.equal(stone.mine, 'none')
  assert.equal(currentSummon([], at('12:00')).stage, 'spirit_monkey')
  assert.equal(currentSummon([], at('15:59')).stage, 'great_sage')
  // 天命大圣、无极大圣未开放：16:00 后没有召唤
  assert.notEqual(currentSummon([], at('16:30')).stage, 'destiny_sage')
  const s = reserve(initial, 'stone_spirit', '09:00')
  assert.equal(currentSummon(s.entries, at('10:59')).mine, 'reserved')
  // 11:00 开启后 10 分钟内点「确认召唤」，11:10 公布结果
  const cast = transition(s, { type: 'summon-cast', key: s.entries[0].key }, at('11:01')).state
  const done = transition(cast, { type: 'tick' }, at('11:10')).state
  assert.equal(currentSummon(done.entries, at('11:10')).mine, 'success')
  // 没点的：不参与匹配，召唤蟠桃罚没
  const missed = transition(s, { type: 'tick' }, at('11:10')).state
  assert.equal(currentSummon(missed.entries, at('11:10')).mine, 'missed')
})
test('18:00 之后今日结束，等 19:00 开放明日的召唤；19:00 起可以召唤明日的', () => {
  const night = currentSummon([], at('18:30'))
  assert.equal(night.kind, 'closed'); assert.equal(night.until, at('19:00'))
  // 下午石灵这一轮已经结束：等 19:00
  assert.equal(realmStatus('stone_spirit', [], at('15:00')), 'ended')
  assert.equal(dailyTodos(initial, at('18:30'))[0].status, 'none')
  // 19:00 起：开放的仙境都可以召唤明天那一轮
  assert.equal(realmStatus('stone_spirit', [], at('19:00')), 'open')
  const todo = dailyTodos(initial, at('19:30'))[0]
  assert.equal(todo.status, 'todo'); assert.ok(todo.sub.startsWith('明日 11:00'))
  const tomorrow11 = Date.parse('2026-09-20T11:00:00+08:00')
  let s = reserve(initial, 'stone_spirit', '19:30')
  assert.equal(s.entries[0].date, '2026-09-20'); assert.equal(s.entries[0].deadline, tomorrow11)
  // 今晚参与的，首页一直显示在等明日匹配；同一轮不能再点第二次
  const wait = dailyTodos(s, at('20:00'))[0]
  assert.equal(wait.status, 'wait'); assert.equal(wait.until, tomorrow11); assert.ok(wait.sub.startsWith('明日 11:00'))
  assert.equal(reserve(s, 'stone_spirit', '21:00'), s)
  // 第二天开启后确认召唤，10 分钟后出结果
  s = transition(s, { type: 'summon-cast', key: s.entries[0].key }, tomorrow11 + 60_000).state
  s = transition(s, { type: 'tick' }, tomorrow11 + 10 * 60_000).state
  assert.equal(s.entries[0].status, 'success')
})
test('仙境状态：可召唤 → 召唤已截止 → 匹配中 → 今日已结束', () => {
  assert.equal(realmStatus('stone_spirit', [], at('09:00')), 'open')
  assert.equal(realmStatus('stone_spirit', [], at('10:52')), 'cutoff')
  assert.equal(realmStatus('stone_spirit', [], at('11:30')), 'live')
  assert.equal(realmStatus('stone_spirit', [], at('12:00')), 'ended')
  const s = reserve(initial, 'stone_spirit', '09:00')
  assert.equal(realmStatus('stone_spirit', s.entries, at('09:30')), 'reserved')
  assert.equal(realmStatus('stone_spirit', s.entries, at('11:30')), 'live-reserved')
})
const status = (st, time) => dailyTodos(st, at(time)).map(t => t.status).join(',')
test('今日待办固定四行：召唤、支付结算、修炼、收款', () => {
  assert.deepEqual(dailyTodos(initial, at('09:00')).map(t => t.kind), ['summon', 'pay', 'train', 'receive'])
  assert.deepEqual(dailyTodos(initial, at('09:00')).map(t => t.label), ['召唤', '支付结算', '修炼', '收款'])
  // 新用户：只有召唤是待处理
  assert.equal(status(initial, '09:00'), 'todo,none,none,none')
  // 点过召唤：等待系统匹配，到点前不用再操作
  let s = reserve(initial, 'stone_spirit', '09:00')
  assert.equal(status(s, '09:30'), 'wait,none,none,none')
  assert.equal(dailyTodos(s, at('09:30'))[0].until, at('11:00'))
  // 11:00 自动匹配成功：支付结算待处理，带金额和倒计时
  // 整点前 10 秒进入倒数，整点起显示正在匹配，后端出结果才揭晓
  assert.equal(dailyTodos(s, at('10:59') + 55_000)[0].live, true)
  // 11:00 开启：待办提示 10 分钟内确认召唤；点了之后是「正在寻找传承人」
  assert.equal(dailyTodos(s, at('11:00') + 5_000)[0].title.includes('召唤已开启'), true)
  assert.equal(dailyTodos(s, at('11:00') + 5_000)[0].cta, '确认召唤')
  s = transition(s, { type: 'summon-cast', key: s.entries[0].key }, at('11:00') + 5_000).state
  assert.equal(dailyTodos(s, at('11:01'))[0].title.includes('正在寻找传承人'), true)
  assert.equal(transition(s, { type: 'tick' }, at('11:04')).state, s)
  s = transition(s, { type: 'tick' }, at('11:10')).state
  const pay = dailyTodos(s, at('11:10') + 1000)
  assert.equal(pay[0].status, 'done'); assert.equal(pay[1].status, 'todo'); assert.equal(pay[1].amountCents, 1000); assert.equal(pay[1].until, at('12:00'))
  assert.equal(dailyTodos({ ...s, usdt: 0 }, at('11:10') + 1000)[1].warn, true)
  // 支付后等传承人确认；入舍后修炼成为待办，点过就完成
  s = transition(s, { type: 'trade-pay', id: s.trades[0].id }, at('11:06')).state
  assert.equal(dailyTodos(s, at('11:07'))[1].status, 'wait')
  s = transition(s, { type: 'tick' }, at('11:10')).state
  assert.equal(s.contracts.length, 1)
  assert.equal(status(s, '11:10'), 'done,none,todo,none')
  assert.equal(dailyTodos({ ...s, balance: 0 }, at('11:10'))[2].warn, true)
  s = transition(s, { type: 'cultivate', action: { type: 'train', ids: [s.contracts[0].id], accelerate: false, expected: 10 } }, at('11:11')).state
  assert.equal(status(s, '11:12'), 'done,none,done,none')
  // 18:00 后今日召唤全部截止
  assert.equal(dailyTodos(initial, at('18:30'))[0].status, 'none')
})
test('首页召唤状态和召唤记录一致：失败写「召唤失败」；失败后又参与明日的，两条都写清楚', () => {
  let s = { ...reserve(initial, 'stone_spirit', '09:00'), demoOutcome: 'refunded' }
  s = transition(s, { type: 'summon-cast', key: s.entries[0].key }, at('11:02')).state
  s = transition(s, { type: 'tick' }, at('11:10')).state
  assert.equal(s.entries[0].status, 'refunded')
  const lost = dailyTodos(s, at('15:00'))[0]
  assert.match(lost.title, /石灵 · 召唤失败/)
  assert.doesNotMatch(lost.title, /等待匹配/)
  assert.match(lost.sub, /已退还/)
  // 晚上又参与了明日的灵猴：今天石灵失败、明日灵猴等待匹配都要看得到
  const night = reserve(s, 'spirit_monkey', '19:30')
  const both = dailyTodos(night, at('20:00'))[0]
  assert.match(both.title, /石灵 召唤失败/)
  assert.match(both.title, /明日 灵猴 等待匹配/)
})

test('不是有效用户：不管什么原因，待办最前面逐条写明原因和怎么恢复', () => {
  const t0 = at('12:30')
  const base = { ...initial, entries: [], trades: [], contracts: [] }
  const valid = s => dailyTodosAll(s, t0).filter(r => r.kind === 'valid')
  // 没参与过召唤、洞府也没有悟空
  const none = valid(base)
  assert.equal(none.length, 1); assert.equal(dailyTodosAll(base, t0)[0].kind, 'valid')
  assert.equal(none[0].title, '本周期还没参与召唤'); assert.equal(none[0].label, '你还不是有效用户'); assert.equal(none[0].cta, '去召唤')
  assert.equal(none[0].href, '/world?stage=wukong')
  // 洞府持有悟空、没漏修：有效，不提醒
  const held = { id: 'c', stage: 'stone_spirit', principal: 1000, started: t0 - 3600e3, completed: 0 }
  assert.equal(valid({ ...base, contracts: [held] }).length, 0)
  // 漏修：去修炼
  const lazy = valid({ ...base, contracts: [{ ...held, started: t0 - 2 * 86_400_000 }] })
  assert.deepEqual(lazy.map(r => r.cta), ['去修炼']); assert.equal(lazy[0].href, '/house'); assert.match(lazy[0].sub, /修炼一次即恢复/)
  // 漏修又有逾期：两条都列出
  const overdue = { id: 'p', role: 'payer', stage: 'stone_spirit', amountCents: 1000, matchedAt: t0 - 9e6, deadline: t0 - 6e6, status: 'overdue', overdueAt: t0 - 6e6, counterparty: { uid: 'x' } }
  const both = valid({ ...base, contracts: [{ ...held, started: t0 - 2 * 86_400_000 }], trades: [overdue] })
  assert.deepEqual(both.map(r => r.title), ['有悟空漏修了', '有一笔付款已逾期'])
  assert.match(both[1].sub, /成功付款一笔/)
  // 暂停期间不列原因（由暂停提示说明）
  assert.equal(valid({ ...base, bannedUntil: t0 + 1000 }).length, 0)
})

test('首页提醒：打款逾期、召唤未确认的未读通知排在最上面；点开看过就不显示', async () => {
  const { dailyTodos } = require('../lib/home.ts')
  const now = Date.parse('2026-09-19T13:00:00+08:00')
  const base = { entries: [], trades: [], contracts: [], balance: 10_000, usdt: 0 }
  const n = (id, at, read) => ({ id, title: id.startsWith('overdue') ? '灵猴 · 本轮打款已逾期' : '石灵 · 本轮召唤未确认', href: '/x', at, ...(read ? { read: true } : {}) })
  const rows = dailyTodos({ ...base, notifications: [n('missed-a', now - 7200e3), n('overdue-b', now - 3600e3), n('remind10-c', now), n('overdue-old', now - 9e6, true)] }, now)
  assert.deepEqual(rows.filter(r => r.kind === 'notice').map(r => r.noticeId), ['overdue-b', 'missed-a'])
  assert.equal(rows[0].kind, 'notice'); assert.equal(rows[0].cta, '查看')
  assert.equal(dailyTodos({ ...base, notifications: [n('overdue-b', now, true)] }, now).some(r => r.kind === 'notice'), false)
})
