import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { SUPPORT_AGENTS, pickAgent } = require('../lib/support-agents.ts')

test('人工客服：9 位，按「客服 N 号」编号，链接都是 DeBox 名片', () => {
  assert.equal(SUPPORT_AGENTS.length, 9)
  SUPPORT_AGENTS.forEach((a, i) => {
    assert.equal(a.name, `客服 ${i + 1} 号`)
    assert.match(a.url, /^https:\/\/m\.debox\.pro\/card\?id=\w+&invite_code=\w+$/)
  })
  assert.equal(new Set(SUPPORT_AGENTS.map(a => a.url)).size, 9)
})

test('联系客服随机分配：每位客服都能分到，不会越界', () => {
  assert.equal(pickAgent(() => 0), SUPPORT_AGENTS[0])
  assert.equal(pickAgent(() => 0.9999), SUPPORT_AGENTS[8])
  const hit = new Set(Array.from({ length: 9 }, (_, i) => pickAgent(() => (i + 0.5) / 9).id))
  assert.equal(hit.size, 9)
})
