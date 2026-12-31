#!/usr/bin/env node
/**
 * 部族购桃奖励 · 模拟测试
 *
 * 1. 边界情况：比例分档、差额拆分的固定例子
 * 2. 随机比对：几十万条随机邀请链，前端 lib/buy-reward.ts 和核对程序的独立算法逐条比对
 * 3. 模拟部族：生成几千人的部族和几千笔购桃，按前端规则导出成和后台一样格式的 CSV，用核对程序检查应当全部一致
 * 4. 故意出错：在导出里埋 9 类错误，检查核对程序是不是都能抓出来
 *
 * 用法：node scripts/buy-reward-check/simulate.mjs [输出目录]
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { check, report } from './check.mjs'

const require = createRequire(import.meta.url)
require('../register-typescript.cjs')
const { buyRewardRate, buyRewardSplit, buyRewardSettleSplit, buyRewardCents, BUY_REWARD_CAP } = require('../../lib/buy-reward.ts')

const OUT = process.argv[2] ?? '/tmp/buy-reward-sim'
fs.mkdirSync(OUT, { recursive: true })
let seed = 20261231
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
const lines = []
const say = s => { lines.push(s); console.log(s) }
let failed = 0
const expect = (ok, what) => { if (!ok) { failed++; say(`  ✗ ${what}`) } }

// ── 1. 边界情况 ────────────────────────────────────
say('## 1. 边界情况')
const tierCases = [[0, 0], [9, 0], [10, 5], [49, 5], [50, 10], [99, 10], [100, 15], [199, 15], [200, 20], [299, 20], [300, 25], [499, 25], [500, 30], [749, 30], [750, 35], [999, 35], [1000, 40], [1499, 40], [1500, 45], [1999, 45], [2000, 50], [99999, 50]]
for (const [n, pct] of tierCases) expect(buyRewardRate(n) === pct, `部族有效 ${n} 人应为 ${pct}%，算出 ${buyRewardRate(n)}%`)
const splitCases = [
  [[20, 30, 40, 50], [20, 10, 10, 10], '需求里的例子'],
  [[20, 30, 30, 50], [20, 10, 0, 20], '比例相同不得'],
  [[30, 20, 40], [30, 0, 10], '比下方低不得'],
  [[0, 0, 15], [0, 0, 15], '下方都没资格，往上传'],
  [[50, 50, 50], [50, 0, 0], '第一级就到上限'],
  [[5, 10, 15, 20, 25, 30, 35, 40, 45, 50], [5, 5, 5, 5, 5, 5, 5, 5, 5, 5], '每级多 5%'],
  [[25], [25], '只有一级，没分完的归平台'],
  [[], [], '没有邀请人'],
]
for (const [chain, want, name] of splitCases) expect(JSON.stringify(buyRewardSplit(chain)) === JSON.stringify(want), `${name}：${chain} 应为 ${want}，算出 ${buyRewardSplit(chain)}`)
say(`  ${tierCases.length} 个分档 + ${splitCases.length} 个差额例子${failed ? '' : '，全部正确'}`)

// ── 2. 随机链比对 ──────────────────────────────────
say('\n## 2. 随机邀请链比对（前端算法 vs 独立算法）')
const independent = rates => { let paid = 0; return rates.map(r => { const c = Math.min(r, 50); const d = c > paid ? c - paid : 0; paid = Math.max(paid, c); return d }) }
const RUNS = 300_000
let diffRuns = 0
for (let i = 0; i < RUNS; i++) {
  const len = Math.floor(rnd() * 12)
  const rates = Array.from({ length: len }, () => buyRewardRate(Math.floor(rnd() ** 2 * 2600)))
  const a = buyRewardSplit(rates), b = independent(rates)
  if (JSON.stringify(a) !== JSON.stringify(b) || a.reduce((s, x) => s + x, 0) > 50) { diffRuns++; if (diffRuns < 5) say(`  ✗ ${rates} → 前端 ${a} / 独立 ${b}`) }
}
expect(diffRuns === 0, `${diffRuns} 条随机链结果不一致`)
say(`  ${RUNS.toLocaleString()} 条随机链，${diffRuns ? `${diffRuns} 条不一致` : '全部一致，且每条合计都不超过 50%'}`)

// ── 3. 模拟部族 + 购桃，导出 CSV ──────────────────
say('\n## 3. 模拟部族与购桃订单')
const N = 3000, DAYS = 3, ORDERS = 6000
const parent = [null]
for (let i = 1; i < N; i++) parent.push(Math.floor(rnd() ** 1.8 * i))   // 越早加入的人下面人越多
const uid = i => `U${String(i).padStart(5, '0')}`
const children = Array.from({ length: N }, () => [])
for (let i = 1; i < N; i++) children[parent[i]].push(i)
// 每天 18:00 结算那一刻各人是否有效（大约 80%，每天有一部分人变化）
const valid = []
let base = Array.from({ length: N }, () => rnd() < 0.8)
for (let d = 0; d < DAYS; d++) { base = base.map(v => (rnd() < 0.1 ? !v : v)); valid.push(base) }
// 每天 18:00 每个人整个部族（所有层级，不含自己）的有效人数：比例按它定
const team = valid.map(v => { const t = new Array(N).fill(0); for (let i = N - 1; i >= 1; i--) t[parent[i]] += t[i] + (v[i] ? 1 : 0); return t })
const day0 = Date.parse('2026-12-28T10:00:00Z')    // 北京时间 12-28 18:00
const settleAtOf = d => day0 + (d + 1) * 86400e3

const users = ['uid,inviter_uid', ...Array.from({ length: N }, (_, i) => `${uid(i)},${parent[i] === null ? '' : uid(parent[i])}`)]
const orders = ['order_id,buyer_uid,amount_usdt,paid_at']
const rl = ['order_id,level,uid,team_valid_count,rate_pct,diff_pct,amount_usdt,status,settle_at']
const st = ['settle_at,uid,is_valid']
for (let d = 0; d < DAYS; d++) for (let i = 0; i < N; i++) st.push(`${new Date(settleAtOf(d)).toISOString()},${uid(i)},${valid[d][i] ? 1 : 0}`)
let maxDepth = 0, cappedOrders = 0, platform = 0, buyTotal = 0, paidTotal = 0
const tierHit = new Map()
for (let k = 0; k < ORDERS; k++) {
  const d = Math.floor(rnd() * DAYS)
  const buyer = 1 + Math.floor(rnd() * (N - 1))
  const amount = (1 + Math.floor(rnd() * 50)) * 10 * 100
  const paidAt = settleAtOf(d) - 86400e3 + 60e3 + Math.floor(rnd() * (86400e3 - 120e3))
  const id = `O${String(k).padStart(5, '0')}`
  orders.push(`${id},${uid(buyer)},${(amount / 100).toFixed(2)},${new Date(paidAt).toISOString()}`)
  buyTotal += amount
  const chain = []
  for (let p = parent[buyer]; p !== null; p = parent[p]) chain.push(p)
  maxDepth = Math.max(maxDepth, chain.length)
  const rates = chain.map(p => buyRewardRate(team[d][p]))
  // 规则 B：18:00 时谁有效先定下来，只在有效用户之间算差额
  const sAt = settleAtOf(d)
  const ok = chain.map(p => valid[d][p])
  const split = buyRewardSettleSplit(rates, ok)
  let paid = 0
  for (let i = 0; i < chain.length; i++) {
    const p = chain[i], amt = buyRewardCents(amount, split[i].diff)
    tierHit.set(rates[i], (tierHit.get(rates[i]) ?? 0) + 1)
    const status = split[i].diff === 0 ? 'none' : ok[i] ? 'settled' : 'void'
    rl.push(`${id},${i + 1},${uid(p)},${team[d][p]},${rates[i]},${split[i].diff},${(amt / 100).toFixed(2)},${status},${new Date(sAt).toISOString()}`)
    if (status === 'settled') paidTotal += amt
    if (ok[i]) paid = Math.max(paid, Math.min(rates[i], BUY_REWARD_CAP))
    if (paid >= BUY_REWARD_CAP) { cappedOrders++; break }
  }
  platform += amount * (BUY_REWARD_CAP - paid) / 100
}
const write = (dir, files) => { fs.mkdirSync(dir, { recursive: true }); for (const [n, rows] of Object.entries(files)) fs.writeFileSync(path.join(dir, n), rows.join('\n') + '\n') }
const good = path.join(OUT, 'good')
write(good, { 'users.csv': users, 'orders.csv': orders, 'reward_lines.csv': rl, 'settlements.csv': st })
say(`  部族 ${N.toLocaleString()} 人，最深 ${maxDepth} 级；${DAYS} 天共 ${ORDERS.toLocaleString()} 笔购桃，合计 ${(buyTotal / 100).toLocaleString()} USDT`)
say(`  到 50% 上限的订单 ${cappedOrders.toLocaleString()} 笔；未分完归平台 ${(platform / 100).toLocaleString()} USDT；已发放 ${(paidTotal / 100).toLocaleString()} USDT`)
say(`  各档出现次数：${[...tierHit].sort((a, b) => a[0] - b[0]).map(([r, n]) => `${r}%×${n}`).join('、')}`)
const r1 = check(good)
expect(r1.errors.length === 0, `正确数据却报了 ${r1.errors.length} 处错误：${r1.errors.slice(0, 3).map(e => e.msg).join('；')}`)
say(`  核对程序检查：${r1.lines.toLocaleString()} 条记录，${r1.errors.length ? `${r1.errors.length} 处不一致` : '全部一致'}`)

// ── 4. 故意埋错，看能不能抓出来 ──────────────────────
say('\n## 4. 故意出错的数据')
const bad = rl.slice()
const rowsOf = id => bad.map((l, i) => [l, i]).filter(([l]) => l && l.startsWith(id + ','))
const setCol = (i, col, v) => { const c = bad[i].split(','); c[col] = v; bad[i] = c.join(',') }
const pickOrder = test => { for (let k = 0; k < ORDERS; k++) { const id = `O${String(k).padStart(5, '0')}`; const rows = rowsOf(id); if (test(rows)) return [id, rows] } }
const planted = []
// ① 比例填错
{ const [id, rows] = pickOrder(r => r.length >= 2 && Number(r[0][0].split(',')[4]) >= 10); setCol(rows[0][1], 4, String(Number(rows[0][0].split(',')[4]) - 5)); planted.push(['比例不对', id]) }
// ② 差额填错（比例相同还给了钱）
{ const [id, rows] = pickOrder(r => r.some(([l]) => l.split(',')[5] === '0' && Number(l.split(',')[4]) > 0)); const [, i] = rows.find(([l]) => l.split(',')[5] === '0' && Number(l.split(',')[4]) > 0); setCol(i, 5, '5'); planted.push(['差额不对', id]) }
// ③ 金额多给 1 USDT
{ const [id, rows] = pickOrder(r => r.some(([l]) => Number(l.split(',')[6]) > 0)); const [l, i] = rows.find(([x]) => Number(x.split(',')[6]) > 0); setCol(i, 6, (Number(l.split(',')[6]) + 1).toFixed(2)); planted.push(['金额不对', id]) }
// ④ 漏算最后一级上级（还没到 50%）
{ const [id, rows] = pickOrder(r => r.length >= 2 && Number(r.at(-1)[0].split(',')[4]) < 50 && r.slice(0, -1).every(([l]) => Number(l.split(',')[4]) < 50)); bad[rows.at(-1)[1]] = null; planted.push(['漏算上级', id]) }
// ⑤ 18:00 不是有效用户却发了
{ const [id, rows] = pickOrder(r => r.some(([l]) => l.split(',')[7] === 'void')); const [, i] = rows.find(([l]) => l.split(',')[7] === 'void'); setCol(i, 7, 'settled'); planted.push(['结算状态不对', id]) }
// ⑥ 购买人自己也拿了
{ const k = 7; const id = `O${String(k).padStart(5, '0')}`; const o = orders[k + 1].split(','); const rows = rowsOf(id); bad.splice(rows.at(-1)[1] + 1, 0, `${id},${rows.length + 1},${o[1]},50,10,5,1.00,settled,${rows[0][0].split(',')[8]}`); planted.push(['购买人拿了奖励', id]) }
// ⑦ 到 50% 后还往上发
{ const [id, rows] = pickOrder(r => Number(r.at(-1)[0].split(',')[4]) === 50 && r.at(-1)[0].split(',')[7] !== 'void' && r.length >= 2 && !planted.some(([, x]) => x === r[0][0].split(',')[0])); const last = rows.at(-1)[0].split(','); bad.splice(rows.at(-1)[1] + 1, 0, `${id},${Number(last[1]) + 1},U99999,3000,50,5,1.00,settled,${last[8]}`); planted.push(['超过上限', id]) }
// ⑧ 下面有人失效，上面的人没补上（按旧规则 A：失效的人也占比例）
{ let done = false
  for (let k = 0; k < ORDERS && !done; k++) {
    const id = `O${String(k).padStart(5, '0')}`, rows = rowsOf(id)
    if (planted.some(([, x]) => x === id)) continue
    for (let j = 0; j < rows.length && !done; j++) {
      const c = rows[j][0].split(','); if (c[7] !== 'settled') continue
      const below = Math.max(0, ...rows.slice(0, j).map(([x]) => Math.min(Number(x.split(',')[4]), 50)))
      const oldRule = Math.max(0, Math.min(Number(c[4]), 50) - below)
      if (oldRule !== Number(c[5])) { setCol(rows[j][1], 5, String(oldRule)); planted.push(['差额不对', id]); done = true }
    }
  }
  expect(done, '没找到能埋「下面失效上面没补」的订单') }
// ⑨ 部族有效人数用了下单时的，不是 18:00 的（比例跟着人数填，看起来自洽）
{ const [id, rows] = pickOrder(r => r.length >= 1 && !planted.some(([, x]) => x === r[0][0].split(',')[0])); const c = rows[0][0].split(','); setCol(rows[0][1], 3, String(Number(c[3]) + 1)); setCol(rows[0][1], 4, String(buyRewardRate(Number(c[3]) + 1))); planted.push(['部族人数不对', id]) }
const badDir = path.join(OUT, 'bad')
write(badDir, { 'users.csv': users, 'orders.csv': orders, 'reward_lines.csv': bad.filter(Boolean), 'settlements.csv': st })
const r2 = check(badDir)
for (const [type, id] of planted) {
  const hit = r2.errors.some(e => e.order === id && e.type === type)
  expect(hit, `埋在 ${id} 的「${type}」没被抓到`)
  say(`  ${hit ? '✓' : '✗'} ${type}（订单 ${id}）`)
}
say(`  埋了 ${planted.length} 类错误，核对程序共报 ${r2.errors.length} 处：${[...new Set(r2.errors.map(e => e.type))].join('、')}`)

say(`\n## 结论\n${failed ? `✗ 有 ${failed} 项没通过` : '✓ 全部通过：前端规则和独立算法一致，核对程序能抓出全部 9 类错误'}`)
fs.writeFileSync(path.join(OUT, 'simulation-report.md'), '# 部族购桃奖励 · 模拟测试报告\n\n' + lines.join('\n') + '\n\n---\n\n' + report(r2) + '\n')
process.exit(failed ? 1 : 0)
