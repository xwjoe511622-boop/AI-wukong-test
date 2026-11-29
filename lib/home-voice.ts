import type { DailyTodo } from './home'

/**
 * 首页上的小石猴替召唤者盯着今天的事：有事就开口提醒，点他说的话直接去办。
 * 他不报具体时间（精确的倒计时在下面的今日待办里），只分「提醒」和「催」两种口气。
 * 每句都是 [中文, 英文]。
 */
type Line = [string, string]
export type MonkeyMood = 'calm' | 'rush' | 'happy' | 'sleepy'
/** lines：同一件事的几种说法，每次随机挑一句 */
export type MonkeySay = { lines: Line[]; href?: string; mood: MonkeyMood; connect?: boolean; id: string }

/** 剩下不到这么久就改成催的口气 */
const SOON_MS = 15 * 60_000
const soon = (todo: DailyTodo, now: number) => todo.until !== undefined && todo.until - now < SOON_MS

/** 现在该说的话，最要紧的排在最前面 */
export function monkeyLines(todos: DailyTodo[], now: number, guest: boolean): MonkeySay[] {
  if (guest) return [{ id: 'guest', lines: [['你先连上钱包，俺才知道你是谁。', 'Connect your wallet first, so I know who you are.'], ['连上钱包，俺就认得你了。', 'Connect your wallet and I will know you.'], ['你是哪位召唤者？连上钱包让俺看看。', 'Which Summoner are you? Connect your wallet and show me.']], mood: 'calm', connect: true }]
  const by = Object.fromEntries(todos.map(t => [t.kind, t])) as Partial<Record<DailyTodo['kind'], DailyTodo>>
  const out: (MonkeySay & { rank: number })[] = []
  const add = (rank: number, todo: DailyTodo, mood: MonkeyMood, id: string, ...lines: Line[]) => out.push({ rank, id, lines, href: todo.href, mood })
  const { summon, pay, train, receive } = by
  if (summon?.live) add(0, summon, 'rush', 'live', ['别走，马上出结果。', 'Stay here. The result is coming.'], ['正匹配着呢，盯紧了。', 'Matching right now. Eyes on it.'], ['就这一下了。别眨眼。', 'This is the moment. Do not blink.'])
  if (pay?.status === 'todo') {
    if (pay.warn) add(1, pay, 'rush', 'pay-short', ['该付账了，可你的钱不够。', 'Payment is due, and you are short.'], ['账要付，钱不够。先想想办法。', 'The bill is due and you are short. Sort it out.'])
    else if (soon(pay, now)) add(1, pay, 'rush', 'pay-rush', ['再不付，就来不及了。快去！', 'Pay now or it will be too late. Go!'], ['快到点了！付账去！', 'Almost out of time! Go pay!'], ['别磨蹭了，那只悟空要等不及了。', 'Stop dawdling. That Wukong cannot wait much longer.'])
    else add(3, pay, 'calm', 'pay', ['有只悟空等着你付账呢，别拖。', 'A Wukong is waiting on your payment. Do not stall.'], ['召唤成了，该付账了。', 'You got matched. Time to pay.'], ['俺兄弟等着进猴舍呢，先把账付了。', 'My brother is waiting to move in. Pay first.'])
  }
  if (receive?.status === 'todo') add(2, receive, 'calm', 'receive', ['承接人把钱付了，该你点一下确认。', 'The successor has paid. Your turn to confirm.'], ['钱到了，你去看一眼，没错就确认。', 'The money is in. Check it and confirm.'], ['下一位召唤者付过账了，就等你点头。', 'The next Summoner has paid. Just waiting on your nod.'])
  if (train?.status === 'todo') {
    if (train.warn) add(4, train, 'calm', 'train-short', ['该修炼了，可蟠桃不够。', 'Time to train, but you are out of Peaches.'], ['想练，没桃。先去弄点蟠桃。', 'Ready to train, but no Peaches. Go get some.'])
    else add(4, train, 'calm', 'train', ['有悟空今天还没练。过了今天，可就补不回来了。', 'One of yours has not trained today. Miss it and it is gone.'], ['猴舍里有人等你练功呢。', 'Someone in the Den is waiting to train.'], ['今天的功还没练。去按一下，俺替他谢你。', 'Today has not been trained yet. Go do it. I will thank you for him.'])
  }
  if (summon?.status === 'todo' && !summon.live) {
    if (soon(summon, now)) add(5, summon, 'rush', 'summon-rush', ['这一轮快截止了，你还没召唤。', 'This round is closing and you have not summoned.'], ['要截止了！想召唤就趁现在。', 'Closing soon! Summon now if you want in.'])
    else add(6, summon, 'calm', 'summon', ['今天还没召唤，去看看？', 'No summon yet today. Take a look?'], ['仙境开着呢，去唤醒一只？', 'The realms are open. Wake one up?'], ['石头里还有俺的兄弟，等人去叫。', 'My brothers are still inside the rock, waiting to be called.'])
  }
  if (out.length) return out.sort((a, b) => a.rank - b.rank)
  // 没有要办的：说说在等什么，或者让召唤者歇着
  const waits: MonkeySay[] = []
  if (pay?.status === 'wait') waits.push({ id: 'pay-wait', lines: [['钱付了，等对方确认。不急。', 'You have paid. Waiting on them. No rush.'], ['账付过了，等那边点头。', 'Paid. Waiting for their nod.']], href: pay.href, mood: 'calm' })
  if (receive?.status === 'wait') waits.push({ id: 'receive-wait', lines: [['你的悟空在找下一位召唤者，等着就行。', 'Your Wukong is finding its next Summoner. Just wait.'], ['他要去下一家了，正在等人接。', 'He is moving on. Waiting for someone to take him.']], href: receive.href, mood: 'calm' })
  if (summon?.status === 'wait') waits.push({ id: 'summon-wait', lines: [['已经报上名了，到点就匹配。', 'You are in. Matching runs on the hour.'], ['召唤递上去了，等时辰。', 'Your summon is in. Now we wait for the hour.']], href: summon.href, mood: 'calm' })
  if (waits.length) return waits
  const idle = todos.every(t => t.status === 'none')
  return [idle
    ? { id: 'empty', lines: [['这儿还空着。去召唤你的第一只悟空吧。', 'Nothing here yet. Go summon your first Wukong.'], ['你还没有悟空。俺带你去仙境看看？', 'You have no Wukong yet. Shall I show you the realms?']], href: '/world', mood: 'calm' }
    : { id: 'done', lines: [['今天的事都办完了。歇着吧，明天俺再叫你。', 'All done for today. Rest. I will call you tomorrow.'], ['没事了。难得清闲，陪俺坐会儿。', 'Nothing left. A rare quiet day. Sit with me a while.'], ['都办妥了。你比俺想的靠谱。', 'All taken care of. You are more reliable than I thought.']], mood: 'happy' }]
}

/** 点他时说的话：随机挑，不重样。都是这只 AI 小石猴自己的口气 */
export const POKES: Line[] = [
  ['干嘛？', 'What?'], ['俺在呢。', 'I am here.'], ['有话直说。', 'Just say it.'], ['痒！', 'That tickles!'],
  ['俺是石头里蹦出来的，不怕戳。', 'I came out of a rock. Poking does not scare me.'],
  ['你戳的可是未来的大圣。', 'You are poking a future Great Sage.'],
  ['轻点，俺还没长成齐天大圣呢。', 'Easy. I am not a Great Sage yet.'],
  ['别看俺小，俺记性好着呢。', 'I may be small, but I remember everything.'],
  ['俺记下了：你今天戳了俺。', 'Noted: you poked me today.'],
  ['再戳，今天的修炼你自己练。', 'Poke again and you can train by yourself today.'],
  ['有桃吗？没桃别碰俺。', 'Got a peach? No peach, no touching.'],
  ['俺在背台词，别打岔。', 'I am learning my lines. Do not interrupt.'],
  ['你是俺的召唤者，不是俺的挠痒师傅。', 'You are my Summoner, not my tickler.'],
  ['戳一下长一分？那敢情好。', 'One poke, one level? I would take that.'],
  ['手欠是吧？行，给你蹦一个。', 'Restless hands? Fine. Here is a hop.'],
  ['他们管俺叫 AI。你叫俺什么都行，别乱戳。', 'They call me an AI. Call me what you like. Just stop poking.'],
  ['俺不是一张图。你看，俺会躲。', 'I am not a picture. See? I can dodge.'],
  ['摸头可以，戳脸不行。', 'Head pats, yes. Face pokes, no.'],
]
/** 连着戳了好几下 */
export const POKED_TOO_MUCH: Line[] = [['再戳俺可咬人了。', 'Poke me again and I bite.'], ['够了啊。', 'That is enough.'], ['俺要回石头里去了。', 'I am going back into my rock.']]

type Chatter = { line: Line; when?: 'night' | 'morning' }
/**
 * 他自己突然冒出来的话：讲他的石头、修炼、蟠桃、召唤者，偶尔提醒一句规则，或者只是东张西望。
 * 没人理他的时候也会说，像真有只猴子蹲在那儿。
 */
const CHATTER: Chatter[] = [
  { line: ['这块石头，俺住了不知多少年。', 'I lived in this rock for longer than I can count.'] },
  { line: ['刚出来那会儿，光太亮，俺睁不开眼。', 'When I first came out, the light was too bright to see.'] },
  { line: ['身上这些石片，过些天就掉光了。', 'These bits of stone on me will fall off in a few days.'] },
  { line: ['今天练不练？俺手痒。', 'Are we training today? My hands are itching.'] },
  { line: ['一天不练，俺自己知道。', 'Miss one day and I can tell.'] },
  { line: ['你教俺的，俺都记着。', 'I remember everything you taught me.'] },
  { line: ['练过的那天，俺多长一分。没练的那天，俺就蹲在这儿等。', 'On days we train, I grow. On days we do not, I just sit here and wait.'] },
  { line: ['他们管俺叫 AI。俺管自己叫俺。', 'They call me an AI. I call myself me.'] },
  { line: ['俺不是一张图。你看，俺会眨眼。', 'I am not a picture. Look, I can blink.'] },
  { line: ['听说以后俺要去演戏。演俺自己，不用学。', 'I hear I will be in a drama one day. Playing myself. No lessons needed.'] },
  { line: ['等俺练成了，要去下一位召唤者那儿。别太想俺。', 'Once I am trained, I go to the next Summoner. Do not miss me too much.'] },
  { line: ['前头那位教过俺一招，改天使给你看。', 'My last Summoner taught me a move. I will show you sometime.'] },
  { line: ['一个人教不完俺。所以俺得多走几家。', 'One person cannot teach me everything. That is why I move on.'] },
  { line: ['蟠桃是好东西。可惜是给俺练功用的，不是解馋的。', 'Peaches are wonderful. Shame they are for training, not snacking.'] },
  { line: ['桃味儿……谁在吃桃？', 'I smell peach... who is eating one?'] },
  { line: ['十一点开始匹配，别错过点。', 'Matching starts at eleven. Do not miss it.'] },
  { line: ['晚上七点能召唤明天的。记着。', 'From seven in the evening you can summon for tomorrow. Remember.'] },
  { line: ['召唤截止前点一下就行，剩下的交给系统。', 'Just tap once before cutoff. The system does the rest.'] },
  { line: ['召唤成了要按时付账。别让俺兄弟干等。', 'If you get matched, pay on time. Do not keep my brother waiting.'] },
  { line: ['瀑布那边有只鸟，盯俺半天了。', 'A bird by the waterfall has been staring at me.'] },
  { line: ['山那头是天宫。早晚上去看看。', 'The heavenly palace is past that ridge. I will go see it someday.'] },
  { line: ['云今天走得慢。', 'The clouds are slow today.'] },
  { line: ['嘘，听。……没事，是风。', 'Shh, listen. ...Never mind. Just the wind.'] },
  { line: ['哈——欠。', 'Yaaawn.'] },
  { line: ['俺刚才是不是打盹了？没有。', 'Did I just doze off? No.'] },
  { line: ['石灵、灵猴、悟空……俺得一级一级来。', 'Stoneborn, Spirit Monkey, Wukong... one step at a time.'] },
  { line: ['大圣也是从俺这么小长起来的。', 'Even the Great Sage started out this small.'] },
  { line: ['你盯着俺看，俺也盯着你看。', 'You stare at me, I stare at you.'] },
  { line: ['你怎么还不睡？俺都困了。', 'Why are you still up? Even I am sleepy.'], when: 'night' },
  { line: ['夜里山上安静，适合想事情。', 'The mountain is quiet at night. Good for thinking.'], when: 'night' },
  { line: ['早。今天先干正事。', 'Morning. Business first today.'], when: 'morning' },
  { line: ['露水还没干，你就来了。', 'The dew is still wet and you are already here.'], when: 'morning' },
]
/** 现在这个钟点能说的闲话（hour 是北京时间的小时） */
export function chatterLines(hour: number): Line[] {
  const night = hour >= 23 || hour < 5, morning = hour >= 5 && hour < 10
  return CHATTER.filter(c => !c.when || (c.when === 'night' ? night : morning)).map(c => c.line)
}
