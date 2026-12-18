import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { SUPPORT_AGENTS, pickAgent } = require('../lib/support-agents.ts')

test('人工客服：2 位，客服 1 号在 DeBox，客服 2 号在 QQ；按「客服 N 号」编号', () => {
  assert.equal(SUPPORT_AGENTS.length, 2)
  SUPPORT_AGENTS.forEach((a, i) => assert.equal(a.name, `客服 ${i + 1} 号`))
  const [debox, qq] = SUPPORT_AGENTS
  assert.equal(debox.app, 'debox'); assert.match(debox.url, /^https:\/\/m\.debox\.pro\/card\?id=\w+&invite_code=\w+$/)
  assert.equal(qq.app, 'qq'); assert.equal(qq.account, '2858566958'); assert.match(qq.url, /^https:\/\/qm\.qq\.com\/q\/\w+$/)
})

test('联系客服随机分配：两位都能分到，不会越界', () => {
  assert.equal(pickAgent(() => 0), SUPPORT_AGENTS[0])
  assert.equal(pickAgent(() => 0.9999), SUPPORT_AGENTS[1])
  assert.equal(new Set([0.1, 0.9].map(r => pickAgent(() => r).id)).size, 2)
})
