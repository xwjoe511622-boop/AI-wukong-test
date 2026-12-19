import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { KB } = require('../lib/assistant/kb.ts')

test('客服：不再有站外客服（DeBox、QQ），官方客服只在站内', () => {
  const text = KB.flatMap(e => e.a).join('\n')
  assert.doesNotMatch(text, /2858566958|DeBox 客服|QQ 客服/)
  assert.match(KB.find(e => e.id === 'verify').a[0], /站内/)
})

