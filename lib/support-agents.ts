/**
 * 人工客服：客服 1 号在 DeBox 上，客服 2 号在 QQ 上。点「去 DeBox 联系 / 去 QQ 添加」打开对方的名片（装了 App 的手机会直接跳进去），
 * 也可以给对方的名片码截图，用 DeBox / QQ 扫一扫加好友。
 * 页面上只写「客服 1 号、2 号」，不写客服本人的名字。链接是从客服给的二维码里解出来的；以后换人、加人，改这里即可。
 */
export type SupportAgent = { id: string; name: string; handle?: string; url: string; avatar: string; qr: string; /** 在哪个 App 上联系 */ app: 'debox' | 'qq'; /** QQ 号，方便手动搜索添加 */ account?: string }
const card = (code: string) => `https://m.debox.pro/card?id=${code}&invite_code=${code}`
export const SUPPORT_AGENTS: SupportAgent[] = [
  { id: 'jay', name: '客服 1 号', app: 'debox', url: card('0kl3dl3w'), avatar: '/assets/support/jay-avatar.webp', qr: '/assets/support/jay-qr.webp' },
  { id: 'qq', name: '客服 2 号', app: 'qq', account: '2858566958', url: 'https://qm.qq.com/q/ZMyKoRsUG4', avatar: '/assets/support/qq-avatar.webp', qr: '/assets/support/qq-qr.webp' },
]

/** 「联系客服」随机分配一位，咨询平均分到每位客服身上 */
export function pickAgent(random = Math.random): SupportAgent {
  return SUPPORT_AGENTS[Math.floor(random() * SUPPORT_AGENTS.length) % SUPPORT_AGENTS.length]
}
