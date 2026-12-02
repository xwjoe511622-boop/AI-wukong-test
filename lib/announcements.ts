import { TRIAL_MODE } from './game-data'

/**
 * 平台公告：首页顶部的公告条显示最新一条，「我的 → 公告中心」列出全部。
 * 现在只有体验说明这一条；以后由后端下发时，把这里换成接口数据即可。
 */
export type Announcement = { id: string; title: string; body: string; date: string }
export const ANNOUNCEMENTS: Announcement[] = TRIAL_MODE
  ? [{ id: 'trial-speed', title: '修炼周期说明', body: '所有阶段均已时间加速，修炼周期统一为 1 天', date: '2026-12-01' }]
  : []
