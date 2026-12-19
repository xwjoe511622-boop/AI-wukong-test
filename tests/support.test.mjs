import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { SUPPORT_AGENTS } = require('../lib/support-agents.ts')

test('人工客服：2 位，DeBox 客服和 QQ 客服', () => {
  assert.equal(SUPPORT_AGENTS.length, 2)
  assert.deepEqual(SUPPORT_AGENTS.map(a => a.name), ['DeBox 客服', 'QQ 客服'])
  const [debox, qq] = SUPPORT_AGENTS
  assert.equal(debox.app, 'debox'); assert.match(debox.url, /^https:\/\/m\.debox\.pro\/card\?id=\w+&invite_code=\w+$/)
  assert.equal(qq.app, 'qq'); assert.equal(qq.account, '2858566958'); assert.match(qq.url, /^https:\/\/qm\.qq\.com\/q\/\w+$/)
})

