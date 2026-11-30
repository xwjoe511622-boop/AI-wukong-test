import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { cultivationRecords } = require('../lib/cultivation-records.ts')
const { RULES, DAY, settlement } = require('../lib/cultivation-preview.ts')

const t0 = Date.UTC(2026, 11, 1, 2, 0)

test('修炼记录：一只悟空一张卡片；进度、累计消耗、修炼值和每天的明细对得上，漏修的那天标出来', () => {
  const rule = RULES.battle_wukong   // 正式版：8 天
  const active = { id: 'a', stage: 'battle_wukong', principal: 50_000, started: t0, completed: 3, trainedDays: [0, 1, 3] }
  const done = { id: 'b', stage: 'wukong', principal: 20_000, started: t0 - 30 * DAY, completed: RULES.wukong.days, trainedDays: Array.from({ length: RULES.wukong.days }, (_, i) => i), finishedAt: t0 - 20 * DAY, claimedAt: t0 - 19 * DAY }
  const now = t0 + 4 * DAY + 3600e3   // 第 5 天，今天还没练
  const rows = cultivationRecords({ contracts: [active], history: [done] }, now)
  assert.deepEqual(rows.map(r => [r.id, r.status]), [['a', '修炼中'], ['b', '已传承']])
  const a = rows[0]
  assert.deepEqual([a.doneDays, a.totalDays, a.missedDays, a.due], [3, rule.cycleDays, 1, true])
  assert.equal(a.spentCents, 3 * rule.daily)
  assert.deepEqual(a.days.map(d => d.state), ['trained', 'trained', 'missed', 'trained', 'waiting'])
  assert.equal(a.days.reduce((sum, d) => sum + d.cents, 0), a.spentCents)
  assert.equal(a.fromCents, 50_000)
  assert.ok(a.nowCents >= 50_000 && a.nowCents <= 50_000 + settlement(active).profit)
  assert.equal(a.href, '/house/room/battle_wukong')
  // 已传承的：修炼值停在期满的数，和传承结算一致
  const b = rows[1]
  assert.equal(b.nowCents, 20_000 + settlement(done).profit)
  assert.equal(b.days.length, RULES.wukong.cycleDays)
  assert.equal(b.missedDays, 0)
  assert.deepEqual(cultivationRecords(null, now), [])
})
