/**
 * 人工客服：站内在线聊天，能发文字和图片（截图）。客服在后台看到并回复。
 *
 * 接口由后端团队提供，地址配在 NEXT_PUBLIC_SUPPORT_API（说明见 docs/support-chat-api.md）：
 *   GET  {API}/chat/messages?address=&after=   拉取这位用户的对话（after = 上次最后一条的时间，只拿新的）
 *   POST {API}/chat/messages                   发一条消息（multipart/form-data：address、uid、lang、text 或 image）
 * 聊天页每 4 秒拉一次新消息。
 * 没配接口时：正式版不显示「转人工」（不让用户点进一个没人回的聊天）；预览版用本机演示数据，客服会自动回一句。
 */
import { SUPPORT_API } from './faq'
import { PREVIEW_ONLY } from './game-data'

export type ChatMessage = {
  id: string
  from: 'user' | 'agent' | 'system'
  text?: string
  /** 图片地址（正式版是后端返回的链接；演示版是本机 data URL） */
  image?: string
  createdAt: number
  /** 客服的称呼，比如「客服 小悟」 */
  agentName?: string
}

export const CHAT_MODE: 'api' | 'demo' | 'off' = SUPPORT_API ? 'api' : PREVIEW_ONLY ? 'demo' : 'off'
export const CHAT_ENABLED = CHAT_MODE !== 'off'
export const CHAT_MAX_CHARS = 500
/** 选图时单张上限；发送前会压到长边 1600px 的 JPEG，一般只有几百 KB */
export const CHAT_MAX_IMAGE_BYTES = 10 * 1024 * 1024
export const CHAT_POLL_MS = 4_000

export function validateChatText(text: string): string | null {
  const n = text.trim().length
  if (!n) return '请输入内容'
  if (n > CHAT_MAX_CHARS) return `一条消息最多 ${CHAT_MAX_CHARS} 个字`
  return null
}

/** 截图发送前压缩：长边不超过 1600px，转 JPEG。截图里的文字仍然清楚，流量小很多 */
export async function compressImage(file: File, maxSide = 1600, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('compress')), 'image/jpeg', quality))
}

export type Outgoing = { address: string; uid: string; lang: 'zh' | 'en'; text?: string; image?: Blob }

export async function sendChat(m: Outgoing): Promise<ChatMessage> {
  if (CHAT_MODE === 'demo') return demoSend(m)
  const body = new FormData()
  body.set('address', m.address); body.set('uid', m.uid); body.set('lang', m.lang)
  if (m.text) body.set('text', m.text.trim())
  if (m.image) body.append('image', m.image, 'screenshot.jpg')
  const res = await fetch(`${SUPPORT_API}/chat/messages`, { method: 'POST', body })
  if (!res.ok) throw new Error(String(res.status))
  return await res.json() as ChatMessage
}

export async function fetchChat(address: string, after = 0): Promise<ChatMessage[]> {
  if (CHAT_MODE === 'demo') return demoRead(address).filter(m => m.createdAt > after && m.createdAt <= Date.now())
  const res = await fetch(`${SUPPORT_API}/chat/messages?address=${encodeURIComponent(address)}&after=${after}`)
  if (!res.ok) throw new Error(String(res.status))
  return (await res.json() as ChatMessage[]).sort((a, b) => a.createdAt - b.createdAt)
}

/** 把新拉到的消息并进已有列表：按 id 去重、按时间排序 */
export function mergeChat(list: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const seen = new Set(list.map(m => m.id))
  const next = [...list, ...incoming.filter(m => !seen.has(m.id))]
  return next.length === list.length ? list : next.sort((a, b) => a.createdAt - b.createdAt)
}

// ---- 预览演示：存在本机浏览器里；客服 2 秒后自动回一句，只为看效果 ----
const DEMO_KEY = (address: string) => `wukong-chat-demo:${address.toLowerCase()}`
const DEMO_AGENT = '客服 小悟'
const blobToDataUrl = (b: Blob) => new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(b) })
function demoRead(address: string): ChatMessage[] { try { return JSON.parse(localStorage.getItem(DEMO_KEY(address)) ?? '[]') as ChatMessage[] } catch { return [] } }
function demoWrite(address: string, list: ChatMessage[]) { try { localStorage.setItem(DEMO_KEY(address), JSON.stringify(list.slice(-60))) } catch { /* 图片太大存不下也不影响演示 */ } }
async function demoSend(m: Outgoing): Promise<ChatMessage> {
  const now = Date.now()
  const mine: ChatMessage = { id: `u${now}`, from: 'user', createdAt: now, ...(m.text ? { text: m.text.trim() } : {}), ...(m.image ? { image: await blobToDataUrl(m.image) } : {}) }
  const list = demoRead(m.address)
  const firstTime = !list.some(x => x.from === 'agent')
  const reply: ChatMessage = { id: `a${now}`, from: 'agent', agentName: DEMO_AGENT, createdAt: now + 2000,
    text: m.image ? '（演示回复）截图收到了，我这边核实一下，请稍等。' : firstTime ? '（演示回复）您好，我是客服小悟，已经看到您的消息了。方便的话发一张相关页面的截图，我帮您查。' : '（演示回复）好的，收到，正在为您处理。' }
  demoWrite(m.address, [...list, mine, reply])
  return mine
}
