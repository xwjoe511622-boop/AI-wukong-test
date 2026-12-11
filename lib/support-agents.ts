/**
 * 人工客服：在 DeBox 上联系。点「去 DeBox 联系」打开对方的 DeBox 名片（装了 DeBox 的手机会直接跳进 App），
 * 也可以点「二维码」给对方的名片码截图，用 DeBox 扫一扫加好友。
 * 链接是从客服给的二维码里解出来的；以后换人、加人，改这里即可。
 */
export type SupportAgent = { id: string; name: string; handle?: string; url: string; avatar: string; qr: string }
const card = (code: string) => `https://m.debox.pro/card?id=${code}&invite_code=${code}`
export const SUPPORT_AGENTS: SupportAgent[] = [
  { id: 'xiaojing', name: '小静', handle: '@xiaojing', url: card('dee5y5ho'), avatar: '/assets/support/xiaojing-avatar.webp', qr: '/assets/support/xiaojing-qr.webp' },
  { id: 'qunkefu', name: '群客服', handle: '@abc678', url: card('h8vb5pn5'), avatar: '/assets/support/qunkefu-avatar.webp', qr: '/assets/support/qunkefu-qr.webp' },
  { id: 'jay', name: 'Jay', url: card('0kl3dl3w'), avatar: '/assets/support/jay-avatar.webp', qr: '/assets/support/jay-qr.webp' },
  { id: 'xiaoer', name: '小儿', url: card('hsj2zn64'), avatar: '/assets/support/xiaoer-avatar.webp', qr: '/assets/support/xiaoer-qr.webp' },
  { id: 'jingshu', name: '静书', url: card('jp7bje63'), avatar: '/assets/support/jingshu-avatar.webp', qr: '/assets/support/jingshu-qr.webp' },
  { id: 'qunzhuli', name: '群助理', handle: '@Shara', url: card('igocvw64'), avatar: '/assets/support/qunzhuli-avatar.webp', qr: '/assets/support/qunzhuli-qr.webp' },
]
