import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { answer } = require('../lib/assistant/match.ts')
const { KB } = require('../lib/assistant/kb.ts')

const hit = (q, id, lang = 'zh') => assert.equal(answer(q, lang).matched, id, q)

test('题库：每条都有中英文问答和关键词，id 不重复', () => {
  assert.ok(KB.length >= 55)
  assert.equal(new Set(KB.map(e => e.id)).size, KB.length)
  for (const e of KB) { assert.ok(e.q[0] && e.q[1] && e.a[0] && e.a[1], e.id); assert.ok(e.keys.length >= 3, e.id) }
})

test('常见问法都能答到对的题', () => {
  hit('我昨天忘了点确认，桃子还能退吗', 'missed')
  hit('没抢到蟠桃退不退', 'refund')
  hit('打款时间多久', 'deadline')
  hit('我晚了没付款怎么办', 'overdue')
  hit('怎么充值', 'deposit')
  hit('充值没到账', 'deposit-missing')
  hit('怎么转账给朋友', 'transfer')
  hit('u能转吗', 'transfer-usdt')
  hit('分身是什么', 'double')
  hit('什么时候传承', 'pass')
  hit('直推奖励多少', 'peer')
  hit('什么是有效用户', 'valid')
  hit('有人私信我说是客服', 'scam')
})

test('问到某个阶段：给这个阶段的专属回答', () => {
  hit('灵猴几点开', 'stage:spirit_monkey')
  hit('齐天大圣修几天', 'stage:great_sage')
  assert.match(answer('灵猴几点开', 'zh').text, /12:00 开启召唤，11:30 截止参与/)
  assert.match(answer('天命大圣什么时候开', 'zh').text, /暂未开放/)
})

test('英文提问用英文回答', () => {
  hit('How do I deposit?', 'deposit')
  hit('what is the double', 'double')
  assert.match(answer('when does stone spirit open', 'zh').text, /^Stone Spirit: opens daily at 11:00/)
})

test('助记词一律提醒防骗；问收益不承诺', () => {
  hit('助记词发给你', 'secret')
  hit('my seed phrase is', 'secret')
  hit('这个稳赚吗', 'profit')
  assert.doesNotMatch(answer('能赚多少', 'zh').text, /稳赚|保证/)
})

test('人工客服按钮只在答不了或需要人工处理时出现', () => {
  const human = q => answer(q, 'zh').links.some(l => l.href === '#human')
  for (const q of ['怎么充值', '灵猴几点开', '什么是悟空分身', '助记词发给你', '逾期没打款怎么办', '有人私信说是客服']) assert.equal(human(q), false, q)
  for (const q of ['我要找人工客服', '充值没到账', '转错网络了怎么办', '我已经付款了对方不确认']) assert.equal(human(q), true, q)
})

test('问客服真假：给官方客服名单', () => {
  hit('怎么确认客服是不是官方的', 'verify')
  hit('官方客服有哪些', 'verify')
  hit('有人私信我说是客服', 'scam')
})

test('匹配不上：给相近问题和人工客服', () => {
  const r = answer('asdfgh', 'zh')
  assert.equal(r.matched, null)
  assert.ok(r.links.some(l => l.href === '#human'))
})

test('人工客服聊天：正式版没接后台不显示；文字校验；消息合并去重排序', () => {
  const { CHAT_MODE, validateChatText, mergeChat } = require('../lib/support-chat.ts')
  assert.equal(CHAT_MODE, 'off') // 没配接口、不是预览：正式版不显示「转人工」
  assert.ok(validateChatText('   '))
  assert.equal(validateChatText('充值没到账'), null)
  assert.ok(validateChatText('x'.repeat(501)))
  const a = { id: 'a', from: 'user', text: '1', createdAt: 1 }, b = { id: 'b', from: 'agent', text: '2', createdAt: 2 }
  assert.deepEqual(mergeChat([b], [a, b]).map(m => m.id), ['a', 'b'])
  const same = [a]; assert.equal(mergeChat(same, [a]), same)
})
