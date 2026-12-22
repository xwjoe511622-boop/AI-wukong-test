/**
 * AI 悟空小助手的「大脑」（不接大模型）：在用户手机上把问题和题库比对，挑最合适的回答。
 * 顺序：防骗（助记词等）→ 收益承诺 → 某个阶段的专属问题 → 题库 → 打招呼 / 致谢 → 匹配不上就给相近问题和人工客服。
 * 以后接大模型时，只替换 answer() 的实现，界面不用动。
 */
import { LEVELS, RESERVATION_CUTOFF_MINUTES } from '../game-data'
import { GO, INTENTS, KB, titleCase, type KbEntry, type KbLink, type Pair } from './kb'
import { canon } from './slang'

export type Lang = 'zh' | 'en'
export type Reply = { text: string; links: KbLink[]; suggestions: Pair[]; matched: string | null }

/** 统一大小写、全角半角，去掉空格和标点 */
export function normalize(s: string) {
  return s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '')
}
const hasCJK = (s: string) => /[㐀-鿿]/.test(s)
/** 用户用英文问就用英文答；有中文字就用中文 */
export const detectLang = (s: string, fallback: Lang): Lang => hasCJK(s) ? 'zh' : /[a-z]/i.test(s) ? 'en' : fallback

/** 关键词命中的分量：中文按字数，英文按长度的三分之一，越长越具体 */
const weight = (k: string) => hasCJK(k) ? k.length : k.length >= 3 ? Math.max(2, k.length / 3) : 1
const bigrams = (s: string) => { const out = new Set<string>(); for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2)); return out }
function similarity(a: string, b: string) {
  const x = bigrams(a), y = bigrams(b)
  if (!x.size || !y.size) return 0
  let hit = 0
  for (const g of x) if (y.has(g)) hit++
  return hit / Math.max(x.size, y.size)
}

/** 题库关键词和标准问法都先改写成标准说法（只算一次） */
const prepared = new WeakMap<KbEntry, { keys: string[]; q: string[] }>()
function prep(e: KbEntry) {
  let p = prepared.get(e)
  if (!p) {
    // 同一条里改写后重复的关键词只算一次
    p = { keys: [...new Set(e.keys.map(k => canon(normalize(k))).filter(Boolean))], q: e.q.map(x => canon(normalize(x))) }
    prepared.set(e, p)
  }
  return p
}

/**
 * 字词相似度（TF-IDF）：把每条的问法和关键词拆成「单字 + 相邻两字」，越少见的字词分量越重。
 * 关键词没逐字命中时，靠它认出意思相近的说法（例如「提现申请了还没到」≈「提现没到账」）。
 */
const grams = (s: string) => { const out: string[] = []; for (let i = 0; i < s.length; i++) { if (hasCJK(s[i])) out.push(s[i]); if (i < s.length - 1) out.push(s.slice(i, i + 2)) } return out }
let tfidf: { idf: Map<string, number>; docs: Map<KbEntry, Map<string, number>>; norms: Map<KbEntry, number> } | null = null
function index() {
  if (tfidf) return tfidf
  const df = new Map<string, number>(), raw = new Map<KbEntry, Set<string>>()
  for (const e of KB) { const p = prep(e); const set = new Set([...p.q, ...p.keys].flatMap(grams)); raw.set(e, set); for (const g of set) df.set(g, (df.get(g) ?? 0) + 1) }
  const idf = new Map([...df].map(([g, n]) => [g, Math.log(1 + KB.length / n)]))
  const docs = new Map<KbEntry, Map<string, number>>(), norms = new Map<KbEntry, number>()
  for (const [e, set] of raw) { const v = new Map([...set].map(g => [g, idf.get(g)!])); docs.set(e, v); norms.set(e, Math.sqrt([...v.values()].reduce((n, x) => n + x * x, 0))) }
  return (tfidf = { idf, docs, norms })
}
export function semantic(text: string, e: KbEntry) {
  const { idf, docs, norms } = index()
  const q = new Set(grams(text)), d = docs.get(e)!
  let dot = 0, qn = 0
  for (const g of q) { const w = idf.get(g) ?? 0; qn += w * w; if (d.has(g)) dot += w * d.get(g)! }
  return qn && norms.get(e) ? dot / Math.sqrt(qn) / norms.get(e)! : 0
}
const SEM_WEIGHT = 12

/** text 须已 normalize + canon */
export function scoreEntry(text: string, e: KbEntry) {
  const p = prep(e)
  // 只算最长的那几个命中，避免「同一个意思的多种写法」叠加把分数刷高
  const hits = p.keys.filter(k => text.includes(k)).sort((a, b) => b.length - a.length)
  const kept: string[] = []
  for (const h of hits) if (!kept.some(k => k.includes(h))) kept.push(h)
  // 被长词包含的短词不再全额计分，只加一点，作为「多处吻合」的加分
  let s = kept.reduce((n, k) => n + weight(k), 0) + 0.5 * (hits.length - kept.length)
  s += 4 * Math.max(...p.q.map(q => similarity(text, q)))
  // 字词相似度只用于中文；英文按单词关键词匹配就够了，拆字母反而会误配
  if (hasCJK(text)) s += SEM_WEIGHT * semantic(text, e)
  return s
}

const hitAny = (text: string, keys: string[]) => keys.some(k => { const nk = canon(normalize(k)); return nk && text.includes(nk) })

/** 文字里提到的阶段（「悟空」太常见，只认「悟空阶段」「水帘洞」这类说法） */
function stageIn(text: string) {
  return LEVELS.find(l => {
    const names = [l.realm, l.nameEn.toLowerCase(), l.realmEn?.toLowerCase()].filter(Boolean) as string[]
    if (l.id === 'wukong') names.push('悟空阶段', '悟空仙境')
    else names.push(l.name)
    if (l.id === 'battle_wukong') names.push('斗战')
    if (l.id === 'great_sage') names.push('齐天')
    if (l.id === 'destiny_sage') names.push('天命')
    if (l.id === 'infinite_sage') names.push('无极')
    return names.some(n => text.includes(normalize(n)))
  })
}
const hh = (h: number) => `${String(h).padStart(2, '0')}:00`
function stageReply(l: (typeof LEVELS)[number], lang: Lang): Reply {
  const cutoff = `${String(l.summonHour - 1).padStart(2, '0')}:${String(60 - RESERVATION_CUTOFF_MINUTES).padStart(2, '0')}`
  const zh = l.isOpen
    ? `${l.name}（${l.realm}）：每天 ${hh(l.summonHour)} 开启召唤，${cutoff} 截止参与，开启后 10 分钟内确认召唤，${hh(l.summonHour + 1)} 前完成打款。修炼值 ${l.rangeMin}–${l.rangeMax} USDT，修炼 ${l.cycleDays} 天，修炼加成 ${l.growthRate}%；召唤蟠桃 ${l.summonCost}，每日修炼 ${l.cultivationCost} 蟠桃。`
    : `${l.name}（${l.realm}）暂未开放，开放时间以公告为准。开放后的参数：修炼值 ${l.rangeMin}–${l.rangeMax} USDT，修炼 ${l.cycleDays} 天，修炼加成 ${l.growthRate}%。`
  const name = titleCase(l.nameEn)
  const en = l.isOpen
    ? `${name}: opens daily at ${hh(l.summonHour)} (UTC+8), joining closes at ${cutoff}, confirm within 10 min of opening, pay by ${hh(l.summonHour + 1)}. Value ${l.rangeMin}–${l.rangeMax} USDT, ${l.cycleDays} days of training, ${l.growthRate}% growth; ${l.summonCost} IP to summon, ${l.cultivationCost} IP per training day.`
    : `${name} is not open yet; watch the announcements. Once open: value ${l.rangeMin}–${l.rangeMax} USDT, ${l.cycleDays} days, ${l.growthRate}% growth.`
  return { text: lang === 'en' ? en : zh, links: l.isOpen ? [{ label: [`去${l.name}`, `Go to ${name}`], href: `/world?stage=${l.id}` }] : [GO.notice], suggestions: [], matched: `stage:${l.id}` }
}

/** 这些问题问到某个阶段时，用阶段专属回答更准 */
const STAGE_TOPICS = new Set(['time', 'cost', 'days', 'growth', 'train-cost', 'realms', 'closed', 'deadline', 'join', 'what'])
const MIN_SCORE = 2
/** 分数到这里算「有把握」；不到、而且第二名很接近时，反问「你是想问…？」而不是硬答 */
const SURE_SCORE = 5
/** 英文没有字词相似度加分，分数整体偏低，门槛相应放低 */
const SURE_SCORE_EN = 3.5
const CLOSE_RATIO = 0.62

export function answer(raw: string, uiLang: Lang): Reply {
  const lang = detectLang(raw, uiLang)
  const t = (p: Pair) => lang === 'en' ? p[1] : p[0]
  const plain = normalize(raw)
  const text = lang === 'zh' ? canon(plain) : plain
  if (!text) return { text: t(INTENTS.greet.a), links: [], suggestions: [], matched: 'greet' }
  if (hitAny(plain, INTENTS.secret.keys)) return { text: t(INTENTS.secret.a), links: [], suggestions: [], matched: 'secret' }

  const ranked = KB.map(e => ({ e, s: scoreEntry(text, e) })).sort((a, b) => b.s - a.s)
  const best = ranked[0]
  const stage = stageIn(plain)
  if (stage && (!best || best.s < MIN_SCORE || STAGE_TOPICS.has(best.e.id))) return stageReply(stage, lang)
  if (hitAny(text, INTENTS.profit.keys) && !/看|在哪|哪里|明细|记录|where|see/.test(text)) return { text: t(INTENTS.profit.a), links: [GO.wiki], suggestions: [['手续费怎么收？', 'What fees are there?'], ['修炼加成是多少？怎么算？', 'How is growth calculated?']], matched: 'profit' }
  if (best && best.s >= MIN_SCORE) {
    const second = ranked[1]
    if (best.s < (hasCJK(text) ? SURE_SCORE : SURE_SCORE_EN) || (second && second.s >= best.s * CLOSE_RATIO)) {
      const options = ranked.slice(0, 3).filter(r => r.s >= best.s * CLOSE_RATIO).map(r => r.e.q)
      return { text: lang === 'en' ? 'Did you mean one of these? Tap the one that fits.' : '我不太确定你想问的是哪个，点一下最接近的：', links: [], suggestions: options, matched: 'clarify' }
    }
    const others = ranked.slice(1, 3).filter(r => r.s >= MIN_SCORE && r.s >= best.s * 0.6).map(r => r.e.q)
    return { text: t(best.e.a), links: best.e.links ?? [], suggestions: others, matched: best.e.id }
  }
  if (text.length <= 8 && hitAny(text, INTENTS.greet.keys)) return { text: t(INTENTS.greet.a), links: [], suggestions: [], matched: 'greet' }
  if (text.length <= 8 && hitAny(text, INTENTS.thanks.keys)) return { text: t(INTENTS.thanks.a), links: [], suggestions: [], matched: 'thanks' }
  // 匹配不上：给相近的问题，并引导人工客服
  const near = ranked.filter(r => r.s > 0.5).slice(0, 3).map(r => r.e.q)
  return {
    text: lang === 'en' ? 'Sorry, I\'m not sure I understood. Did you mean one of these? You can also reach live support.' : '这个问题我还没学会～你是想问下面这些吗？也可以直接联系人工客服。',
    links: [GO.human], suggestions: near, matched: null,
  }
}
