/**
 * 给客服留言：用户写问题、附截图，提交到后端，客服在后台看到并回复；用户在「我的留言」看处理状态和回复。
 *
 * 接口由后端团队提供，地址配在 NEXT_PUBLIC_SUPPORT_API（说明见 docs/support-tickets-api.md）：
 *   POST {API}/tickets          提交留言（multipart/form-data）
 *   GET  {API}/tickets?address= 我的留言列表
 * 没配接口时：正式版不显示留言入口（不让用户看到「即将开放」）；预览版用本机演示数据，方便看效果。
 */
import { SUPPORT_API } from './faq'
import { PREVIEW_ONLY } from './game-data'

type Pair = [string, string]

export const TICKET_TYPES: Pair[] = [
  ['充值 / 提现', 'Deposit / withdrawal'],
  ['打款 / 收款', 'Payment / receipt'],
  ['召唤', 'Summoning'],
  ['修炼 / 传承', 'Training / passing on'],
  ['转账', 'Transfer'],
  ['团队奖励', 'Team rewards'],
  ['账户 / 其他', 'Account / other'],
]
export const TICKET_MIN_CHARS = 5
export const TICKET_MAX_CHARS = 1000
export const TICKET_MAX_IMAGES = 3
/** 选图时单张上限；上传前会压到长边 1600px 的 JPEG，一般只有几百 KB */
export const TICKET_MAX_IMAGE_BYTES = 10 * 1024 * 1024

export type TicketStatus = 'pending' | 'replied' | 'closed'
export type Ticket = {
  id: string
  type: number
  content: string
  images: string[]
  uid: string
  address: string
  createdAt: number
  status: TicketStatus
  reply?: string
  repliedAt?: number
}
export const STATUS_LABEL: Record<TicketStatus, Pair> = {
  pending: ['待处理', 'Pending'],
  replied: ['客服已回复', 'Replied'],
  closed: ['已解决', 'Resolved'],
}

/** 正式接口 or 预览演示 */
export const TICKETS_MODE: 'api' | 'demo' | 'off' = SUPPORT_API ? 'api' : PREVIEW_ONLY ? 'demo' : 'off'
export const TICKETS_ENABLED = TICKETS_MODE !== 'off'

/** 小助手回答里的「联系人工客服」：按问题预选留言类型 */
export const TICKET_TYPE_FOR: Record<string, number> = {
  'deposit-missing': 0, 'wrong-network': 0, withdraw: 0,
  'paid-not-confirmed': 1, overdue: 1,
  ban: 2,
  'transfer-fail': 4,
}

export function validateTicket(content: string, images: number): string | null {
  const n = content.trim().length
  if (n < TICKET_MIN_CHARS) return `问题描述至少 ${TICKET_MIN_CHARS} 个字`
  if (n > TICKET_MAX_CHARS) return `问题描述最多 ${TICKET_MAX_CHARS} 个字`
  if (images > TICKET_MAX_IMAGES) return `截图最多 ${TICKET_MAX_IMAGES} 张`
  return null
}

/** 截图上传前压缩：长边不超过 1600px，转 JPEG。截图里的文字仍然清楚，流量小很多 */
export async function compressImage(file: File, maxSide = 1600, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('compress')), 'image/jpeg', quality))
}

export type NewTicket = { type: number; content: string; images: Blob[]; uid: string; address: string; lang: 'zh' | 'en' }

export async function submitTicket(t: NewTicket): Promise<Ticket> {
  if (TICKETS_MODE === 'demo') return demoSubmit(t)
  const body = new FormData()
  body.set('type', TICKET_TYPES[t.type][0]); body.set('typeIndex', String(t.type))
  body.set('content', t.content.trim()); body.set('uid', t.uid); body.set('address', t.address); body.set('lang', t.lang)
  t.images.forEach((b, i) => body.append('images', b, `screenshot-${i + 1}.jpg`))
  const res = await fetch(`${SUPPORT_API}/tickets`, { method: 'POST', body })
  if (!res.ok) throw new Error(String(res.status))
  return await res.json() as Ticket
}

export async function listTickets(address: string): Promise<Ticket[]> {
  if (TICKETS_MODE === 'demo') return demoList(address)
  const res = await fetch(`${SUPPORT_API}/tickets?address=${encodeURIComponent(address)}`)
  if (!res.ok) throw new Error(String(res.status))
  const list = await res.json() as Ticket[]
  return list.sort((a, b) => b.createdAt - a.createdAt)
}

// ---- 预览演示：存在本机浏览器里；提交 1 分钟后模拟客服回复，只为看效果 ----
const DEMO_KEY = (address: string) => `wukong-tickets-demo:${address.toLowerCase()}`
const DEMO_REPLY_MS = 60_000
const blobToDataUrl = (b: Blob) => new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(b) })
function demoRead(address: string): Ticket[] { try { return JSON.parse(localStorage.getItem(DEMO_KEY(address)) ?? '[]') as Ticket[] } catch { return [] } }
async function demoSubmit(t: NewTicket): Promise<Ticket> {
  const images = await Promise.all(t.images.map(blobToDataUrl))
  const ticket: Ticket = { id: `T${Date.now().toString().slice(-8)}`, type: t.type, content: t.content.trim(), images, uid: t.uid, address: t.address, createdAt: Date.now(), status: 'pending' }
  try { localStorage.setItem(DEMO_KEY(t.address), JSON.stringify([ticket, ...demoRead(t.address)].slice(0, 20))) } catch { /* 截图太大存不下也不影响演示 */ }
  return ticket
}
function demoList(address: string): Ticket[] {
  const now = Date.now()
  return demoRead(address).map(t => t.status === 'pending' && now - t.createdAt > DEMO_REPLY_MS
    ? { ...t, status: 'replied' as const, repliedAt: t.createdAt + DEMO_REPLY_MS, reply: '（演示回复）您好，已收到您的留言和截图，正在核实，处理结果会在这里回复您。' }
    : t)
}
