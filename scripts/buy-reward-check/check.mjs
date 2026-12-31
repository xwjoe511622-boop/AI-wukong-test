#!/usr/bin/env node
/**
 * 部族购桃奖励 · 核对程序
 *
 * 读后台导出的 CSV，按规则独立重算每一笔，列出所有对不上的地方。
 * 这里的算法是单独写的，不引用前端 lib/buy-reward.ts，两边互相印证。
 * 规则 B：比例按 18:00 结算时的部族有效人数；差额按那一刻的有效用户计算，失效的人不占比例。
 *
 * 用法：node scripts/buy-reward-check/check.mjs <导出目录> [--out report.md]
 * 目录里需要：users.csv、orders.csv、reward_lines.csv；可选 settlements.csv
 * 格式见同目录 README.md。
 */
import fs from 'node:fs'
import path from 'node:path'

// ── 规则（独立写一份）──────────────────────────────
const TIERS = [[2000, 50], [1500, 45], [1000, 40], [750, 35], [500, 30], [300, 25], [200, 20], [100, 15], [50, 10], [10, 5]]
const CAP = 50
const rateFor = n => { for (const [need, pct] of TIERS) if (n >= need) return pct; return 0 }
const cents = s => Math.round(Number(s) * 100)
/** 北京时间下一个 18:00（含正好 18:00 之后的算第二天） */
function nextSettle(ms) {
  const bj = new Date(ms + 8 * 3600e3)
  let at = Date.UTC(bj.getUTCFullYear(), bj.getUTCMonth(), bj.getUTCDate(), 18) - 8 * 3600e3
  if (at <= ms) at += 86400e3
  return at
}

// ── CSV ──────────────────────────────────────────
function readCsv(file, required = true) {
  if (!fs.existsSync(file)) { if (required) throw new Error(`缺少文件：${file}`); return null }
  const lines = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim())
  const head = split(lines[0]).map(h => h.trim())
  return lines.slice(1).map((l, i) => { const v = split(l); const row = { _line: i + 2 }; head.forEach((h, j) => { row[h] = (v[j] ?? '').trim() }); return row })
}
function split(line) {
  const out = []; let cur = '', q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++ } else if (c === '"') q = false; else cur += c }
    else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = '' } else cur += c
  }
  out.push(cur); return out
}

// ── 核对 ─────────────────────────────────────────
export function check(dir) {
  const users = readCsv(path.join(dir, 'users.csv'))
  const orders = readCsv(path.join(dir, 'orders.csv'))
  const lines = readCsv(path.join(dir, 'reward_lines.csv'))
  const settle = readCsv(path.join(dir, 'settlements.csv'), false)

  const inviter = new Map(users.map(u => [u.uid, u.inviter_uid || null]))
  const validAt = settle ? new Map(settle.map(s => [`${Date.parse(s.settle_at)}|${s.uid}`, /^(1|true|yes|是)$/i.test(s.is_valid)])) : null
  // settlements.csv 覆盖了某个 18:00 的全部用户时，按邀请关系算出每人那一刻整个部族的有效人数，核对 team_valid_count
  const teamAt = new Map()
  if (settle) {
    const bySettle = new Map()
    for (const s of settle) { const at = Date.parse(s.settle_at); if (!bySettle.has(at)) bySettle.set(at, new Map()); bySettle.get(at).set(s.uid, /^(1|true|yes|是)$/i.test(s.is_valid)) }
    for (const [at, v] of bySettle) {
      if (users.some(u => !v.has(u.uid))) continue
      const t = new Map(users.map(u => [u.uid, 0]))
      for (const u of users) if (v.get(u.uid)) for (let p = inviter.get(u.uid), g = 0; p && g < 10_000; p = inviter.get(p), g++) t.set(p, (t.get(p) ?? 0) + 1)
      teamAt.set(at, t)
    }
  }
  const byOrder = new Map()
  for (const l of lines) { if (!byOrder.has(l.order_id)) byOrder.set(l.order_id, []); byOrder.get(l.order_id).push(l) }

  const errors = []
  const err = (type, order, msg) => errors.push({ type, order, msg })
  let checkedLines = 0, paidTotal = 0, buyTotal = 0, voidCount = 0
  const orderIds = new Set(orders.map(o => o.order_id))
  for (const id of byOrder.keys()) if (!orderIds.has(id)) err('多余记录', id, `reward_lines 里有这笔订单，但 orders.csv 里没有`)

  for (const o of orders) {
    const buy = cents(o.amount_usdt), paidAt = Date.parse(o.paid_at)
    buyTotal += buy
    const got = (byOrder.get(o.order_id) ?? []).sort((a, b) => Number(a.level) - Number(b.level))
    // 购买人往上的真实邀请链
    const chain = []
    for (let p = inviter.get(o.buyer_uid), guard = 0; p && guard < 10_000; p = inviter.get(p), guard++) chain.push(p)
    if (got.some(l => l.uid === o.buyer_uid)) err('购买人拿了奖励', o.order_id, `购买人 ${o.buyer_uid} 出现在奖励记录里`)

    let paid = 0, sum = 0
    for (let k = 0; k < chain.length; k++) {
      const l = got[k]
      if (!l) {
        if (paid < CAP) err('漏算上级', o.order_id, `第 ${k + 1} 级 ${chain[k]} 没有记录，此时累计只有 ${paid}%（未到 ${CAP}%）`)
        break
      }
      checkedLines++
      if (Number(l.level) !== k + 1) err('层级不连续', o.order_id, `第 ${k + 1} 条记录的 level 是 ${l.level}`)
      if (l.uid !== chain[k]) { err('邀请链不对', o.order_id, `第 ${k + 1} 级应是 ${chain[k]}，记录是 ${l.uid}`); break }
      const team = Number(l.team_valid_count), rate = Number(l.rate_pct), diff = Number(l.diff_pct)
      const realTeam = teamAt.get(nextSettle(paidAt))?.get(l.uid)
      if (realTeam !== undefined && realTeam !== team) err('部族人数不对', o.order_id, `${l.uid} 18:00 结算时部族有效 ${realTeam} 人（应为 ${rateFor(realTeam)}%），记录 ${team} 人`)
      const wantRate = rateFor(team)
      if (rate !== wantRate) err('比例不对', o.order_id, `${l.uid} 部族有效 ${team} 人应为 ${wantRate}%，记录 ${rate}%`)
      const capped = Math.min(wantRate, CAP), wantDiff = capped > paid ? capped - paid : 0
      if (diff !== wantDiff) err('差额不对', o.order_id, `${l.uid} 比例 ${wantRate}%，下方有效用户最高 ${paid}%，差额应为 ${wantDiff}%，记录 ${diff}%`)
      // 18:00 那一刻是否有效：有 settlements.csv 用它，没有就看这一行是不是 void
      const vAt = validAt?.get(`${nextSettle(paidAt)}|${l.uid}`)
      const isValid = vAt ?? l.status !== 'void'
      const wantAmt = Math.round(buy * wantDiff / 100)
      if (Math.abs(cents(l.amount_usdt) - wantAmt) > 1) err('金额不对', o.order_id, `${l.uid} 应得 ${(wantAmt / 100).toFixed(2)}，记录 ${l.amount_usdt}`)
      // 规则 B：18:00 不是有效用户的人不占比例，也不计入合计
      if (isValid) { paid = Math.max(paid, capped); sum += diff }
      // 结算：下一个 18:00；那一刻有效才发，否则失效
      if (l.settle_at && Number.isFinite(paidAt) && Date.parse(l.settle_at) !== nextSettle(paidAt)) err('结算时间不对', o.order_id, `${l.uid} 应在 ${new Date(nextSettle(paidAt)).toISOString()} 结算，记录 ${l.settle_at}`)
      if (validAt && wantDiff > 0 && l.status) {
        const v = validAt.get(`${nextSettle(paidAt)}|${l.uid}`)
        const want = v === undefined ? null : v ? 'settled' : 'void'
        if (want && !l.status.startsWith(want === 'settled' ? 'settled' : 'void') && !(want === 'settled' && l.status === 'claimed')) err('结算状态不对', o.order_id, `${l.uid} 18:00 ${v ? '是' : '不是'}有效用户，应为 ${want}，记录 ${l.status}`)
      }
      if (l.status === 'void') voidCount++
      else paidTotal += cents(l.amount_usdt)
      if (paid >= CAP) {
        for (const extra of got.slice(k + 1)) if (Number(extra.diff_pct) > 0) err('超过上限', o.order_id, `已到 ${CAP}% 后 ${extra.uid} 仍有 ${extra.diff_pct}%`)
        break
      }
    }
    if (got.length > chain.length) err('多余记录', o.order_id, `记录有 ${got.length} 级，邀请链只有 ${chain.length} 级`)
    if (sum > CAP) err('超过上限', o.order_id, `合计 ${sum}% 超过 ${CAP}%`)
  }
  return { orders: orders.length, lines: checkedLines, buyTotal, paidTotal, voidCount, errors }
}

export function report(r) {
  const byType = {}
  for (const e of r.errors) byType[e.type] = (byType[e.type] ?? 0) + 1
  const out = [
    `# 部族购桃奖励 · 核对报告`, '',
    `- 订单：${r.orders} 笔，购桃金额合计 ${(r.buyTotal / 100).toFixed(2)} USDT`,
    `- 核对奖励记录：${r.lines} 条，已发放 ${(r.paidTotal / 100).toFixed(2)} USDT（占 ${r.buyTotal ? (r.paidTotal / r.buyTotal * 100).toFixed(2) : 0}%），失效 ${r.voidCount} 条`,
    `- 结果：${r.errors.length ? `发现 ${r.errors.length} 处不一致` : '全部一致 ✅'}`, '',
  ]
  if (r.errors.length) {
    out.push('| 类型 | 数量 |', '| --- | --- |', ...Object.entries(byType).map(([t, n]) => `| ${t} | ${n} |`), '', '## 明细（最多 200 条）', '', '| 订单 | 类型 | 说明 |', '| --- | --- | --- |')
    for (const e of r.errors.slice(0, 200)) out.push(`| ${e.order} | ${e.type} | ${e.msg} |`)
  }
  return out.join('\n')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2]
  if (!dir) { console.error('用法：node check.mjs <导出目录> [--out report.md]'); process.exit(2) }
  const r = check(dir), text = report(r)
  const i = process.argv.indexOf('--out')
  if (i > 0) fs.writeFileSync(process.argv[i + 1], text)
  console.log(text)
  process.exit(r.errors.length ? 1 : 0)
}
