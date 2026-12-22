
/**
 * 平台公告：首页顶部的公告条显示最新一条，「我的 → 公告中心」列出全部。
 * 现在先写死在这里；以后由后端下发时，把这里换成接口数据即可。
 */
export type Announcement = { id: string; title: string; body: string; date: string }
export const ANNOUNCEMENTS: Announcement[] = [
  { id: 'launch', title: 'AI 悟空正式上线', body: 'AI 悟空正式上线！每日 11:00—15:00，五大仙境依次开启召唤。召唤开启后请在 10 分钟内点「确认召唤」，召唤成功后请在本轮结束前完成打款。有疑问请联系客服。', date: '2026-12-11' },
]
