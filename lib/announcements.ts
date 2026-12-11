
/**
 * 平台公告：首页顶部的公告条显示最新一条，「我的 → 公告中心」列出全部。
 * 现在没有公告；以后由后端下发时，把这里换成接口数据即可。
 */
export type Announcement = { id: string; title: string; body: string; date: string }
export const ANNOUNCEMENTS: Announcement[] = []
