import { RULES, dayIndex, trainedDays, type Contract } from './cultivation-preview'
import type { Stage } from './game-data'

/**
 * 修炼之后，悟空会对召唤者说一句话，有时还会问一句、让召唤者回一个字。
 * 回的字只决定它的脾气往哪边长（胆：桀骜 ↔ 沉稳；心：仁厚 ↔ 凌厉），不影响蟠桃和修炼值。
 * 脾气会显示成名字前的称号，并随悟空传给下一位召唤者——这就是「被一位位召唤者接力训练」。
 *
 * 现在这些话是预先写好的原创句子，按阶段的口气、当天的情形和脾气来挑；
 * 以后接上大模型，把 speech() 换成当场生成即可，界面不用动。
 * 每句都是 [中文, 英文]。
 */
type Line = [string, string]
type Voice = 'stone' | 'young' | 'main' | 'sage'
type Mood = 'first' | 'inherit' | 'streak' | 'missed' | 'bold' | 'calm' | 'kind' | 'stern' | 'plain'
const VOICE: Record<Stage, Voice> = { stone_spirit: 'stone', spirit_monkey: 'young', wukong: 'main', battle_wukong: 'main', great_sage: 'main', destiny_sage: 'main', infinite_sage: 'sage' }

const LINES: Record<Voice, Partial<Record<Mood, Line[]>> & { plain: Line[] }> = {
  // 石灵：刚醒，只会蹦几个字
  stone: {
    first: [['……亮。你，是谁？', '…Light. You. Who?'], ['醒了。你在。', 'Awake. You are here.']],
    inherit: [['换人了。你的手，暖一点。', 'A new one. Your hand is warmer.']],
    streak: [['你又来了。好。', 'You came again. Good.'], ['天天来。记住了。', 'Every day. I remember.']],
    missed: [['昨天，没有你。冷。', 'Yesterday. No you. Cold.'], ['等了。你没来。', 'I waited. You did not come.']],
    plain: [['石头里，有风。', 'Inside the stone. Wind.'], ['热了一点。', 'A little warmer.'], ['听见心跳了。是俺的。', 'A heartbeat. Mine.'], ['想动。还动不了。', 'I want to move. Not yet.'], ['外面，很大吗？', 'Outside. Is it big?']],
  },
  // 灵猴：活泼，话短
  young: {
    first: [['是你叫俺出来的？这山真高！', 'You called me out? This mountain is huge!'], ['俺有手有脚了！你看见没？', 'I have hands and feet now! See?']],
    inherit: [['前头那位爱带俺爬树。你带俺干啥？', 'The last one took me climbing. What will you show me?']],
    streak: [['又是你！俺就知道你会来。', 'You again! I knew you would come.'], ['三天啦，俺翻跟头不晕了。', 'Three days. Flips no longer make me dizzy.']],
    missed: [['昨天你去哪了？俺把桃核都数了一遍。', 'Where were you yesterday? I counted every peach pit.'], ['你没来，俺自己练的，练歪了。', 'You were gone. I trained alone and got it wrong.']],
    plain: [['今天跳得比昨天远一截！', 'Jumped farther than yesterday!'], ['水里那只猴子，是俺吗？', 'That monkey in the water. Is that me?'], ['俺想去山那边看看。', 'I want to see what is past that ridge.'], ['手心发烫，是不是要变厉害了？', 'My palms are burning. Am I getting stronger?'], ['再练一会儿，就一会儿。', 'A little longer. Just a little.']],
  },
  // 悟空到天命大圣：倔，有野气，不耍贫嘴
  main: {
    first: [['是你把俺叫醒的？行，这笔账俺记下了。', 'So you woke me. Fine. I will remember that.'], ['睁眼头一个看见的是你。别让俺失望。', 'First face I see is yours. Do not let me down.'], ['俺还不知道自己能走多远。你陪着看看。', 'I do not know how far I can go. Stay and watch.']],
    inherit: [['前头那位教俺先出手。你呢，你想教俺什么？', 'The last one taught me to strike first. What will you teach me?'], ['俺身上有别人留下的功夫。你的，从今天算起。', 'I carry what others left in me. Yours starts today.'], ['换了召唤者，棒子还是这根。来吧。', 'New summoner, same staff. Let us begin.']],
    streak: [['第三天了。你倒是比俺想的有耐性。', 'Day three. You have more patience than I thought.'], ['一天没落。俺开始信你了。', 'Not one day missed. I am starting to trust you.'], ['天天见你，这筋骨也认得你了。', 'I see you daily. Even my bones know you now.'], ['你来得准时，俺练得痛快。', 'You show up on time. I train hard for it.']],
    missed: [['昨日你没来。俺对着石壁站了一夜，倒也清净。', 'You did not come yesterday. I faced the wall all night. Quiet, at least.'], ['少练一天，筋骨就钝一分。这道理你比俺懂。', 'Skip a day and the body dulls. You know that better than I do.'], ['昨天那一课没了，补不回来。今天别再漏。', 'Yesterday is gone for good. Do not miss today.'], ['俺不问你去哪了。来了就练。', 'I will not ask where you were. You are here. We train.']],
    bold: [['今日这口气顺了。天再高，俺也想上去看一眼。', 'Today I can breathe. However high the sky, I want a look.'], ['谁挡路，俺就问他一句：让，还是不让。', 'Whoever blocks the road gets one question: move, or not.'], ['棒子嫌轻了。该换个重的。', 'This staff feels light. Time for a heavier one.'], ['俺不认"差不多"这三个字。', 'I do not accept "good enough."']],
    calm: [['不急。棒子握得住，比挥得快要紧。', 'No rush. A firm grip matters more than a fast swing.'], ['今天只练了一招，练了一千遍。', 'One move today. A thousand times.'], ['风大的时候，站稳就是本事。', 'In a hard wind, standing still is the skill.'], ['先看清，再动手。这是你教的。', 'Look first, then move. You taught me that.']],
    kind: [['今天收了三分力。伤不着人，也算功夫。', 'Held back today. Not hurting anyone is skill too.'], ['山下有只小猴跟着俺练，俺没赶它。', 'A little monkey trained behind me. I let it stay.'], ['能打赢，和要不要打，是两回事。', 'Being able to win and needing to fight are different things.']],
    stern: [['该打的，一棒不少。这是规矩。', 'What is owed gets paid in full. That is the rule.'], ['今天没留手。心里反倒干净。', 'No holding back today. Feels cleaner that way.'], ['对错要分清。俺不替人糊涂。', 'Right is right. I will not blur it for anyone.']],
    plain: [['筋骨开了。明日再来。', 'Body is loose now. Come again tomorrow.'], ['这一趟练得不坏。', 'That was a decent session.'], ['俺好像又记住了点什么。', 'I think I learned something again.'], ['汗出透了，脑子倒清楚。', 'Soaked in sweat, and my head is clear.'], ['你在旁边，俺练得认真些。', 'I train harder when you are watching.'], ['今天的云，比昨天矮。', 'The clouds sit lower than yesterday.']],
  },
  // 逆天行·悟空：话少，每句都重
  sage: {
    first: [['你来了。坐。', 'You came. Sit.'], ['万象归一。从你开始。', 'All things become one. Starting with you.']],
    inherit: [['许多人教过俺。你是下一个。', 'Many have taught me. You are next.']],
    streak: [['日日如此，便是道。', 'Day after day. That is the way.'], ['你没断，俺也没断。', 'You did not stop. Neither did I.']],
    missed: [['昨日空了一格。空着，也是一课。', 'Yesterday was empty. That is a lesson too.'], ['缺的那天，不必追。', 'Do not chase the day you missed.']],
    plain: [['静。', 'Stillness.'], ['棒已无形。', 'The staff has no shape now.'], ['天地很大。俺不急。', 'The world is vast. I am in no hurry.'], ['今日无事。甚好。', 'Nothing happened today. Good.'], ['看山还是山。', 'The mountain is a mountain again.']],
  },
}

export type Axis = 'bold' | 'kind'
/** 它问召唤者的话：两个字里选一个。第一个字让这一项 +1，第二个字 −1 */
const QUESTIONS: { axis: Axis; ask: Line; a: Line; b: Line }[] = [
  { axis: 'bold', ask: ['遇上打不过的，是战，还是退？', 'Facing one you cannot beat: fight, or fall back?'], a: ['战', 'Fight'], b: ['退', 'Fall back'] },
  { axis: 'bold', ask: ['前头是悬崖，是跳，还是绕？', 'A cliff ahead: jump, or go around?'], a: ['跳', 'Jump'], b: ['绕', 'Go around'] },
  { axis: 'bold', ask: ['有人笑你是只猴子，是争，还是忍？', 'They laugh that you are just a monkey: answer back, or let it go?'], a: ['争', 'Answer'], b: ['忍', 'Let go'] },
  { axis: 'bold', ask: ['山门紧闭，是闯，还是等？', 'The gate is shut: break in, or wait?'], a: ['闯', 'Break in'], b: ['等', 'Wait'] },
  { axis: 'bold', ask: ['赢了一场，是追，还是停？', 'You won the round: press on, or stop?'], a: ['追', 'Press on'], b: ['停', 'Stop'] },
  { axis: 'kind', ask: ['有人跪地求饶，是放，还是罚？', 'One kneels and begs: release, or punish?'], a: ['放', 'Release'], b: ['罚', 'Punish'] },
  { axis: 'kind', ask: ['小妖偷了你的桃，是饶，还是打？', 'An imp stole your peach: forgive, or strike?'], a: ['饶', 'Forgive'], b: ['打', 'Strike'] },
  { axis: 'kind', ask: ['手下败将来投奔，是收，还是拒？', 'A beaten foe asks to join you: accept, or refuse?'], a: ['收', 'Accept'], b: ['拒', 'Refuse'] },
  { axis: 'kind', ask: ['路遇不平，是管，还是走？', 'You pass a wrong being done: step in, or walk on?'], a: ['管', 'Step in'], b: ['走', 'Walk on'] },
  { axis: 'kind', ask: ['旧敌落难，是救，还是看？', 'An old enemy is in trouble: help, or watch?'], a: ['救', 'Help'], b: ['看', 'Watch'] },
]
/** 召唤者回了之后，它接的那一句：[这一项, 选的是第几个] */
const REPLIES: Record<Axis, [Line[], Line[]]> = {
  bold: [
    [['好。那就不退。', 'Good. Then no retreat.'], ['俺也是这么想的。', 'My thought exactly.'], ['记下了。下回俺先上。', 'Noted. Next time I go first.']],
    [['行。留得住力气，才有下一回。', 'Fine. Save the strength for next time.'], ['你比俺沉得住气。俺学着。', 'You are steadier than I am. I will learn.'], ['记下了。先看，再动。', 'Noted. Look first, then move.']],
  ],
  kind: [
    [['好。放他一马，俺也睡得踏实。', 'Good. Let him go. I will sleep easier.'], ['记下了。能不伤人，就不伤。', 'Noted. Harm no one if I can help it.'], ['你心软。俺不讨厌。', 'You are soft-hearted. I do not mind.']],
    [['好。错了就得认。', 'Good. A wrong must be answered.'], ['记下了。规矩立在前头。', 'Noted. Rules come first.'], ['你下得了手。俺也不含糊。', 'You do not flinch. Neither will I.']],
  ],
}
const TITLES: Record<Axis, [Line, Line]> = { bold: [['桀骜', 'Defiant'], ['沉稳', 'Steady']], kind: [['仁厚', 'Gentle'], ['凌厉', 'Fierce']] }

const hash = (text: string) => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const pick = <T,>(list: T[], seed: string) => list[hash(seed) % list.length]

/**
 * 前面的召唤者留下的痕迹：经过几位、把脾气带到了哪里。
 * 目前没有后端，拿不到上一位的真实数据，这里按悟空的编号给一份固定的示例；接上后端后换成真的。
 */
export function prior(c: Contract) {
  const h = hash(`prior:${c.id}`)
  const keepers = h % 4
  return keepers ? { keepers, bold: (h >>> 3) % 5 - 2, kind: (h >>> 7) % 5 - 2 } : { keepers: 0, bold: 0, kind: 0 }
}
const questionFor = (c: Contract, day: number) => day % 2 === 0 ? pick(QUESTIONS, `q:${c.id}:${day}`) : null
/** 到某一天为止的脾气（含前人留下的） */
export function temper(c: Contract, uptoDay = Infinity) {
  const base = prior(c)
  const out = { bold: base.bold, kind: base.kind }
  for (const [key, value] of Object.entries(c.answers ?? {})) {
    const day = Number(key)
    const q = day <= uptoDay ? questionFor(c, day) : null
    if (q) out[q.axis] += value === 0 ? 1 : -1
  }
  return out
}
/** 名字前的称号：哪一项偏得多就叫什么；都不明显就没有 */
export function title(c: Contract): Line | null {
  const t = temper(c)
  const axis: Axis = Math.abs(t.bold) >= Math.abs(t.kind) ? 'bold' : 'kind'
  return Math.abs(t[axis]) >= 2 ? TITLES[axis][t[axis] > 0 ? 0 : 1] : null
}
/** 这只悟空一共经过几位召唤者（含现在这位） */
export const keeperCount = (c: Contract) => prior(c).keepers + 1

export type Speech = { line: Line; question: { ask: Line; options: [Line, Line] } | null; answer: 0 | 1 | null; reply: Line | null }
/** 第 day 天（从 0 起）修炼之后它说的话。没修炼的那天不说话 */
export function speech(c: Contract, day: number): Speech | null {
  const trained = trainedDays(c)
  if (!trained.includes(day)) return null
  const voice = LINES[VOICE[c.stage]]
  const base = prior(c)
  let streak = 0
  for (let d = day; d >= 0 && trained.includes(d); d--) streak++
  const t = temper(c, day - 1)
  const mood: Mood = day === 0 ? (base.keepers ? 'inherit' : 'first')
    : !trained.includes(day - 1) ? 'missed'
    : streak >= 3 && streak % 2 === 1 ? 'streak'
    : Math.abs(t.bold) >= 2 && Math.abs(t.bold) >= Math.abs(t.kind) ? (t.bold > 0 ? 'bold' : 'calm')
    : Math.abs(t.kind) >= 2 ? (t.kind > 0 ? 'kind' : 'stern')
    : 'plain'
  const line = pick(voice[mood] ?? voice.plain, `l:${c.id}:${day}`)
  const q = questionFor(c, day)
  const answer = c.answers?.[day] ?? null
  return { line, question: q ? { ask: q.ask, options: [q.a, q.b] } : null, answer, reply: q && answer !== null ? pick(REPLIES[q.axis][answer], `r:${c.id}:${day}`) : null }
}
/** 现在这一天（用于修炼台） */
export const speechNow = (c: Contract, now: number) => speech(c, Math.min(RULES[c.stage].days - 1, dayIndex(c, now)))
