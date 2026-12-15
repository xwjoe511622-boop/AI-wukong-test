import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { answer } = require('../lib/assistant/match.ts')
const cases = require('./fixtures/assistant-oral.json')

// 口语测试集：用户的大白话问法。每次改题库或对照表都跑一遍，保证越改越准。
test('口语问法：直接答对，或反问时选项里有正确答案；不许答错', () => {
  const wrong = [], miss = []
  let direct = 0
  for (const [q, id] of cases) {
    const r = answer(q, 'zh')
    if (r.matched === id) { direct++; continue }
    if (r.matched === 'clarify') {
      const want = require('../lib/assistant/kb.ts').KB.find(e => e.id === id)
      if (want && r.suggestions.some(s => s[0] === want.q[0])) continue
    }
    ;(r.matched ? wrong : miss).push(`${q} → ${r.matched ?? '未答上'}（应为 ${id}）`)
  }
  assert.deepEqual(wrong, [], '答错了')
  assert.deepEqual(miss, [], '没答上')
  assert.ok(direct / cases.length >= 0.85, `直接答对率 ${direct}/${cases.length}`)
})
