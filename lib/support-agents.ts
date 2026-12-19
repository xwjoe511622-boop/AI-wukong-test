/**
 * 人工客服：DeBox 客服、QQ 客服，用户自己选。点「去 DeBox 联系 / 去 QQ 添加」打开对方的名片（装了 App 的手机会直接跳进去），
 * 也可以给对方的名片码截图，用 DeBox / QQ 扫一扫加好友。
 * 页面上只写「DeBox 客服」「QQ 客服」，不写客服本人的名字。链接是从客服给的二维码里解出来的；以后换人、加人，改这里即可。
 */
export type SupportAgent = { id: string; name: string; /** 英文界面的名字 */ nameEn: string; handle?: string; url: string; avatar: string; qr: string; /** 在哪个 App 上联系 */ app: 'debox' | 'qq'; /** QQ 号，方便手动搜索添加 */ account?: string }
const card = (code: string) => `https://m.debox.pro/card?id=${code}&invite_code=${code}`
export const SUPPORT_AGENTS: SupportAgent[] = [
  { id: 'jay', name: 'DeBox 客服', nameEn: 'DeBox support', app: 'debox', url: card('0kl3dl3w'), avatar: '/assets/support/jay-avatar.webp', qr: '/assets/support/jay-qr.webp' },
  { id: 'qq', name: 'QQ 客服', nameEn: 'QQ support', app: 'qq', account: '2858566958', url: 'https://qm.qq.com/q/ZMyKoRsUG4', avatar: '/assets/support/qq-avatar.webp', qr: '/assets/support/qq-qr.webp' },
]
