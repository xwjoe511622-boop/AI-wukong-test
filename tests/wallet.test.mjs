import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { isAddress, shortAddress, demoAddress, uidOf } = require('../lib/wallet.ts')
const { createProduct, productTransition: transition, parseProduct } = require('../lib/product-state.ts')
const now = Date.parse('2026-09-19T10:00:00+08:00')
const me = '0x3f9a11112222333344445555666677778888c21b'

test('钱包地址：只认 0x 开头的 40 位十六进制', () => {
  assert.equal(isAddress(me), true)
  assert.equal(isAddress('0x123'), false)
  assert.equal(isAddress('WK9C37096F9B3707DC'), false)
  assert.equal(isAddress(me.slice(2)), false)
})
test('页面上显示缩写：前 6 位…后 4 位', () => {
  assert.equal(shortAddress(me), '0x3f9a…c21b')
  assert.equal(shortAddress(''), '')
  assert.equal(shortAddress('demo'), 'demo')
})
test('演示地址由文字确定性生成，格式合法且互不相同', () => {
  assert.equal(demoAddress('a'), demoAddress('a'))
  assert.notEqual(demoAddress('a'), demoAddress('b'))
  assert.equal(isAddress(demoAddress('uid:pay-1')), true)
})
test('以钱包地址作为身份建档：邀请码合法，存档可读回，对方与成员都是地址', () => {
  const s = createProduct(now, me, { balance: 100_000, usdt: 1_000_000 })
  assert.equal(s.playerId, me)
  // UID 就是邀请码：7 位数字，同一个地址永远是同一个号
  assert.match(s.inviteCode, /^[1-9]\d{6}$/)
  assert.equal(s.inviteCode, uidOf(me))
  assert.equal(uidOf(me.toUpperCase().replace('0X', '0x')), uidOf(me))
  // 旧存档里 WK 开头的邀请码自动换成 7 位 UID
  assert.equal(parseProduct(JSON.stringify({ ...s, inviteCode: 'WK9C37096F9B3707DC', inviter: 'WK1111111111111111' })).inviteCode, uidOf(me))
  assert.equal(parseProduct(JSON.stringify({ ...s, inviteCode: 'WK9C37096F9B3707DC', inviter: 'WK1111111111111111' })).inviter, undefined)
  assert.deepEqual(parseProduct(JSON.stringify(s)).playerId, me)
  const net = transition(s, { type: 'demo-network' }, now).state
  assert.ok(net.members.every(m => isAddress(m.uid)))
  assert.equal(new Set(net.members.map(m => m.uid)).size, net.members.length)
})
test('蟠桃和 USDT 都按 UID 转，地址不转', () => {
  const s = transition(createProduct(now, me, { balance: 100_000, usdt: 1_000_000 }), { type: 'demo-network' }, now).state
  const down = uidOf(s.members[0].uid)
  const to = (to, currency = 'peach') => transition(s, { type: 'transfer-to', currency, amountCents: 5000, to }, now).state
  assert.equal(to('some-uid-12345678'), s)
  assert.equal(to(s.members[0].uid), s)
  assert.equal(to(s.inviteCode), s)
  assert.equal(to(down).balance, s.balance - 5000)
})

test('USDT 转账：只转部族或往上；每笔 2 USDT 手续费从数量里扣并单独记账；数量须大于手续费', () => {
  const s = transition(createProduct(now, me, { balance: 100_000, usdt: 10_000 }), { type: 'demo-network' }, now).state
  const down = uidOf(s.members[0].uid)
  const send = (amountCents, to = down, from = s) => transition(from, { type: 'transfer-to', currency: 'usdt', amountCents, to }, now).state
  const sent = send(1_234)
  assert.equal(sent.usdt, 10_000 - 1_234)
  assert.equal(sent.balance, s.balance)
  assert.equal(sent.records[0].kind, 'transfer_out')
  assert.equal(sent.records[0].amountCents, -1_034)
  assert.equal(sent.records[0].currency, 'usdt')
  assert.equal(sent.records[1].kind, 'usdt_transfer_fee')
  assert.equal(sent.records[1].amountCents, -200)
  assert.equal(send(200), s)
  assert.equal(send(201).usdt, 10_000 - 201)
  assert.equal(send(10_000).usdt, 0)
  assert.equal(send(10_001), s)
  assert.equal(send(500, '1234567'), s)
  assert.equal(send(500, s.inviteCode), s)
})

test('充值到账：USDT 余额增加、明细多一笔充值；同一笔链上转账只入账一次', () => {
  const s = createProduct(now, demoAddress('me'))
  const once = transition(s, { type: 'deposit', amountCents: 12_345, txHash: '0xabc' }, now).state
  assert.equal(once.usdt, s.usdt + 12_345)
  assert.equal(once.records[0].kind, 'deposit')
  assert.equal(once.records[0].currency, 'usdt')
  assert.equal(transition(once, { type: 'deposit', amountCents: 12_345, txHash: '0xabc' }, now).state.usdt, once.usdt)
  assert.equal(transition(s, { type: 'deposit', amountCents: 0, txHash: '0xdef' }, now).state.usdt, s.usdt)
})

test('修改用户名：2–12 个字，可以反复改，清空恢复默认；存档能读回', () => {
  const s = createProduct(now, me, { balance: 100_000, usdt: 1_000_000 })
  assert.equal(s.nickname, undefined)
  const named = transition(s, { type: 'set-name', name: '  花果山  小圣 ' }, now).state
  assert.equal(named.nickname, '花果山 小圣')
  assert.equal(parseProduct(JSON.stringify(named)).nickname, '花果山 小圣')
  for (const name of ['悟', '一二三四五六七八九十一二三', '<b>悟空</b>']) assert.equal(transition(named, { type: 'set-name', name }, now).state, named)
  assert.equal(transition(named, { type: 'set-name', name: 'Wukong No.1' }, now).state.nickname, 'Wukong No.1')
  assert.equal(transition(named, { type: 'set-name', name: '   ' }, now).state.nickname, undefined)
})
