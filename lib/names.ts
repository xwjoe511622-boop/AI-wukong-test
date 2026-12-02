import { PREVIEW_ONLY } from './game-data'
import { hashOf } from './wallet'

/** 没起名字的用户统一显示这个 */
export const DEFAULT_NAME = '悟空召唤者'
/** 预览页的示例名字：没有后端时，按地址给示例用户配一个固定的名字（约三成不起名，显示默认名） */
const DEMO = ['花果山小圣', '云游客', '筋斗云', '水帘洞主', '紫霞', '金箍棒', '东海龙宫', '灵台方寸', '蟠桃会', '火眼金睛', '七十二变', '天蓬', '卷帘', '白龙', '南天门', '凌霄宝殿', '五行山下', '斜月三星', '流沙河', '芭蕉扇', 'Monkey King', 'Cloud Rider', 'Lotus', 'Jade']
/**
 * 别人的名字：后端给了就用后端的；预览页没有后端，用示例名字；都没有就是空（界面显示默认名）。
 * 名字是用户自己起的，显示时一律不翻译
 */
export function nameFor(address: string, given?: string | null) {
  if (given?.trim()) return given.trim()
  if (!PREVIEW_ONLY || !address) return ''
  const n = hashOf(`name:${address.toLowerCase()}`)
  return n % 10 < 3 ? '' : DEMO[n % DEMO.length]
}
