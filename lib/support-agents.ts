/**
 * 人工客服：在 DeBox 上联系。点「去 DeBox 联系」打开对方的 DeBox 名片（装了 DeBox 的手机会直接跳进 App），
 * 也可以点「二维码」给对方的名片码截图，用 DeBox 扫一扫加好友。
 * 页面上只写「客服 1 号、2 号…」，不写客服本人的名字。链接是从客服给的二维码里解出来的；以后换人、加人，改这里即可。
 */
export type SupportAgent = { id: string; name: string; handle?: string; url: string; avatar: string; qr: string }
const card = (code: string) => `https://m.debox.pro/card?id=${code}&invite_code=${code}`
export const SUPPORT_AGENTS: SupportAgent[] = [
  { id: 'xiaojing', name: '客服 1 号', url: card('dee5y5ho'), avatar: '/assets/support/xiaojing-avatar.webp', qr: '/assets/support/xiaojing-qr.webp' },
  { id: 'qunkefu', name: '客服 2 号', url: card('h8vb5pn5'), avatar: '/assets/support/qunkefu-avatar.webp', qr: '/assets/support/qunkefu-qr.webp' },
  { id: 'jay', name: '客服 3 号', url: card('0kl3dl3w'), avatar: '/assets/support/jay-avatar.webp', qr: '/assets/support/jay-qr.webp' },
  { id: 'xiaoer', name: '客服 4 号', url: card('hsj2zn64'), avatar: '/assets/support/xiaoer-avatar.webp', qr: '/assets/support/xiaoer-qr.webp' },
  { id: 'jingshu', name: '客服 5 号', url: card('jp7bje63'), avatar: '/assets/support/jingshu-avatar.webp', qr: '/assets/support/jingshu-qr.webp' },
  { id: 'qunzhuli', name: '客服 6 号', url: card('igocvw64'), avatar: '/assets/support/qunzhuli-avatar.webp', qr: '/assets/support/qunzhuli-qr.webp' },
  { id: 'namo', name: '客服 7 号', url: card('o96teyjm'), avatar: '/assets/support/namo-avatar.webp', qr: '/assets/support/namo-qr.webp' },
  { id: 'lian', name: '客服 8 号', url: card('7tck9pkr'), avatar: '/assets/support/lian-avatar.webp', qr: '/assets/support/lian-qr.webp' },
  // 9 号给的是手机拍屏幕的照片，二维码按解出的链接重新生成
  { id: 'lisa', name: '客服 9 号', url: card('4t4pax59'), avatar: '/assets/support/lisa-avatar.webp', qr: '/assets/support/lisa-qr.webp' },
]

/** 「联系客服」随机分配一位，咨询平均分到每位客服身上 */
export function pickAgent(random = Math.random): SupportAgent {
  return SUPPORT_AGENTS[Math.floor(random() * SUPPORT_AGENTS.length) % SUPPORT_AGENTS.length]
}
