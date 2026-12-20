/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // 兼容旧书签、缓存的页面和外部分享链接。只映射本次迁移的资源。
  async rewrites() {
    const names = [
      'action-button-long', 'action-button-medium', 'action-button-short',
      'action-buttons-source', 'ai-wukong-logo', 'card-adult-monkey',
      'card-bimawen', 'card-monkey-king', 'card-qitian',
      'card-stone-monkey', 'card-young-monkey', 'characters/battle_wukong',
      'characters/destiny_sage', 'characters/great_sage', 'characters/infinite_sage',
      'characters/spirit_monkey', 'characters/stone_spirit', 'characters/wukong',
      'contract-scroll', 'house-sanctuary', 'invite-journey',
      'nav-home-active', 'nav-home-default', 'nav-house-active',
      'nav-house-default', 'nav-me-active', 'nav-me-default',
      'nav-rail', 'nav-source', 'nav-world-active',
      'nav-world-default', 'peach', 'player-emblem',
      'player-seal', 'profile-palace', 'room-adult',
      'room-horse', 'room-king', 'room-sage',
      'room-stone', 'room-wuji', 'room-young',
      'tier/medal-0', 'tier/medal-1', 'tier/medal-2',
      'tier/medal-3', 'ui-kit', 'wukong-world-background',
      'wukong-world-daylight',
    ]
    const aliases = {
      'banners': 'action-buttons-source',
      'emblem': 'player-seal',
      'navbar': 'nav-source',
      'realm-adult': 'realm-adult-source',
      'realm-bimawen': 'realm-bimawen-source',
      'realm-monkeyking': 'realm-monkeyking-source',
      'realm-qitian': 'realm-qitian-source',
      'realm-stone': 'realm-stone-source',
      'realm-young': 'realm-young-source',
      'wallet-peach': 'peach',
    }
    // 静态海报与同名的修炼动图分开，避免旧链接触发动图下载。
    const posters = ['adult', 'bimawen', 'monkeyking', 'qitian', 'stone', 'wuji', 'young']
    return [
      ...posters.map(stage => ({
        source: `/assets/cultivation/${stage}.jpg`,
        destination: `/assets/cultivation/${stage}-poster.webp`,
      })),
      { source: '/assets/avatars/default-monkey.jpg', destination: '/assets/avatars/default-monkey.webp' },
      { source: '/assets/nitian/reveal-poster.jpg', destination: '/assets/nitian/reveal-poster.webp' },
      ...names.map(name => ({ source: `/assets/${name}.png`, destination: `/assets/${name}.webp` })),
      ...Object.entries(aliases).map(([from, to]) => ({ source: `/assets/${from}.png`, destination: `/assets/${to}.webp` })),
    ]
  },
  async headers() {
    return [{ source: '/(.*)', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    ] }, ...['/assets/:path*', '/videos/:path*'].map(source => ({
      source,
      headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, must-revalidate' }],
    }))]
  },
}

export default nextConfig
