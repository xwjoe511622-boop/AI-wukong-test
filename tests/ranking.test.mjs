import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { ranking, rankingPeriod, myProfit, RANKING_SIZE } = require('../lib/ranking.ts')
const { profitAfter } = require('../lib/cultivation-preview.ts')
const { uidOf } = require('../lib/wallet.ts')

const DAY = 86_400_000
// 2026-12-02（周三）10:00 北京时间
const now = Date.UTC(2026, 11, 2, 2, 0, 0)
const me = '0x3f9a11112222333344445555666677778888c21b'

test('榜单周期按北京时间：每日榜是当天，每周榜是周一 00:00 到下周一 00:00', () => {
  const daily = rankingPeriod(now, false)
  assert.equal(new Date(daily.from + 8 * 3_600_000).toISOString(), '2026-12-02T00:00:00.000Z')
  assert.equal(daily.to - daily.from, DAY)
  const weekly = rankingPeriod(now, true)
  assert.equal(new Date(weekly.from + 8 * 3_600_000).toISOString(), '2026-11-30T00:00:00.000Z')
  assert.equal(weekly.to - weekly.from, 7 * DAY)
  // 周日 23:59 还在本周，周一 00:00 进下一周
  assert.equal(rankingPeriod(weekly.to - 1, true).from, weekly.from)
  assert.equal(rankingPeriod(weekly.to, true).from, weekly.to)
})
test('我的盈利只算这一期里完成传承的悟空的修炼增长', () => {
  const h = (claimedAt, completed) => ({ id: `h${claimedAt}`, stage: 'stone_spirit', principal: 10_000, started: claimedAt - DAY, completed, claimedAt })
  const { from, to } = rankingPeriod(now, false)
  const state = { playerId: me, history: [h(from + 1000, 1), h(from - 1000, 1), h(to + 5, 1), h(from + 2000, 0)] }
  assert.equal(myProfit(state, from, to), profitAfter(state.history[0], 1))
})
test('榜单由后端给：最多前 100 名，自己在榜上就显示名次；没给就是空榜、未上榜', () => {
  const empty = ranking({ playerId: me, history: [] }, now, false)
  assert.deepEqual([empty.rows.length, empty.mine.rank, empty.mine.profitCents, empty.demo], [0, null, 0, false])
  const rows = Array.from({ length: 130 }, (_, i) => ({ rank: i + 1, uid: uidOf(`0x${String(i).padStart(40, '0')}`), address: i === 6 ? me : `0x${String(i).padStart(40, '0')}`, profitCents: 100_000 - i * 10 }))
  const board = ranking({ playerId: me.toUpperCase().replace('0X', '0x'), history: [], ranking: rows }, now, true)
  assert.equal(board.rows.length, RANKING_SIZE)
  assert.deepEqual([board.mine.rank, board.mine.profitCents, board.weekly, board.demo], [7, 100_000 - 60, true, false])
})
