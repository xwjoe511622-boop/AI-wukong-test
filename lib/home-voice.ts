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
  // 开启后 10 分钟内要点「确认召唤」：催着去点；点过了才是等结果
  if (summon?.live && summon.cta === '确认召唤') add(0, summon, 'rush', 'cast', ['召唤开了！快去点「确认召唤」。', 'Summoning is open! Tap "Confirm summon".'], ['就 10 分钟，晚了蟠桃就失效了。', 'Ten minutes only, or the IP is forfeited.'], ['快，法阵已经亮了。', 'Hurry, the circle is lit.'])
  else if (summon?.live) add(0, summon, 'rush', 'live', ['别走，马上出结果。', 'Stay here. The result is coming.'], ['正给你找传承人呢，盯紧了。', 'Finding your passer-on. Eyes on it.'], ['就这一下了。别眨眼。', 'This is the moment. Do not blink.'])
  // 打款逾期、召唤未确认：先说这个（首页最上面也有提醒）
  const notice = todos.find(t => t.kind === 'notice')
  if (notice) {
    if (notice.noticeId?.startsWith('overdue-')) add(1, notice, 'calm', 'notice-overdue', ['上一轮你打款迟到啦，蟠桃已经给了传承人。', 'You were late paying last round; the IP went to the keeper.'], ['俺都到门口了，你没来付账……下回准时点。', 'I was at the door and you never paid... be on time next time.'])
    else add(1, notice, 'calm', 'notice-missed', ['上一轮你报了名却没点确认，俺等了你 10 分钟呢。', 'You joined last round but never confirmed. I waited ten minutes.'], ['放俺鸽子了吧？下回记得点「确认召唤」。', 'Stood me up, huh? Remember to tap Confirm summon next time.'])
  }
  if (pay?.status === 'todo') {
    if (pay.warn) add(1, pay, 'rush', 'pay-short', ['该付账了，可你的钱不够。', 'Payment is due, and you are short.'], ['账要付，钱不够。先想想办法。', 'The bill is due and you are short. Sort it out.'])
    else if (soon(pay, now)) add(1, pay, 'rush', 'pay-rush', ['再不付，就来不及了。快去！', 'Pay now or it will be too late. Go!'], ['快到点了！付账去！', 'Almost out of time! Go pay!'], ['别磨蹭了，那只悟空要等不及了。', 'Stop dawdling. That Wukong cannot wait much longer.'])
    else add(3, pay, 'calm', 'pay', ['有只悟空等着你付账呢，别拖。', 'A Wukong is waiting on your payment. Do not stall.'], ['召唤成了，该付账了。', 'You got matched. Time to pay.'], ['俺兄弟等着进洞府呢，先把账付了。', 'My brother is waiting to move in. Pay first.'])
  }
  if (receive?.status === 'todo') add(2, receive, 'calm', 'receive', ['承接人把钱付了，该你点一下确认。', 'The successor has paid. Your turn to confirm.'], ['钱到了，你去看一眼，没错就确认。', 'The money is in. Check it and confirm.'], ['下一位召唤者付过账了，就等你点头。', 'The next Summoner has paid. Just waiting on your nod.'])
  if (train?.status === 'todo') {
    if (train.warn) add(4, train, 'calm', 'train-short', ['该修炼了，可蟠桃不够。', 'Time to train, but you are out of IP.'], ['想练，没桃。先去弄点蟠桃。', 'Ready to train, but no IP. Go get some.'])
    else add(4, train, 'calm', 'train', ['有悟空今天还没练。过了今天，可就补不回来了。', 'One of yours has not trained today. Miss it and it is gone.'], ['洞府里有人等你练功呢。', 'Someone in the Den is waiting to train.'], ['今天的功还没练。去按一下，俺替他谢你。', 'Today has not been trained yet. Go do it. I will thank you for him.'])
  }
  if (summon?.status === 'todo' && !summon.live) {
    if (soon(summon, now)) add(5, summon, 'rush', 'summon-rush', ['这一轮快截止了，你还没召唤。', 'This round is closing and you have not summoned.'], ['要截止了！想召唤就趁现在。', 'Closing soon! Confirm summon if you want in.'])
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
  ['哎，别戳眼睛。', 'Hey, not the eyes.'],
  ['俺的毛是金的，别给摸秃了。', 'My fur is gold. Do not rub it off.'],
  ['尾巴不许碰。', 'The tail is off limits.'],
  ['戳俺干什么，戳待办去。', 'Why poke me? Go poke your to-dos.'],
  ['你今天心情不错嘛。', 'Someone is in a good mood today.'],
  ['俺数着呢，这是今天第几下了？', 'I am counting. How many is that today?'],
  ['想俺了？', 'Missed me?'],
  ['嗯？有桃？', 'Hm? IP?'],
  ['嘿嘿。', 'Heh heh.'],
  ['吱。', 'Eek.'],
  ['俺刚想起一句台词，被你戳忘了。', 'I just remembered a line and you poked it right out of me.'],
  ['你这一下，俺学会了：躲。', 'From that poke I learned one thing: dodge.'],
  ['等俺长成大圣，你可戳不着了。', 'When I am a Great Sage you will not be able to reach me.'],
  ['行行行，俺醒着呢。', 'All right, all right, I am awake.'],
  ['俺是 AI，也是猴。猴都怕痒。', 'I am an AI, and a monkey. Monkeys are ticklish.'],
  ['你手上有桃味儿。', 'Your hand smells like peach.'],
  ['再戳，石片要掉你手上了。', 'Keep poking and a chip of stone will land in your hand.'],
  ['俺认得你的手。', 'I know that hand.'],
  ['这算修炼吗？不算。', 'Does this count as training? No.'],
  ['别闹，俺在看云。', 'Stop it, I am watching the clouds.'],
  ['好好好，给你翻个跟头……下次。', 'Fine, fine, I will do a somersault... next time.'],
  ['你戳俺一下，俺就多记你一分。', 'Every poke, I remember you a little more.'],
  ['俺还小，经不起这么戳。', 'I am still little. Go easy.'],
  ['召唤者都像你这么闲吗？', 'Are all Summoners this idle?'],
  ['有事说事，没事喂桃。', 'Business, or peaches. Pick one.'],
  ['哼。', 'Hmph.'],
  ['咦，你的手指是暖的。', 'Oh. Your finger is warm.'],
  ['俺要告诉下一位召唤者：你爱戳人。', 'I am telling my next Summoner that you poke.'],
  ['别以为俺不会还手。', 'Do not think I will not poke back.'],
  ['再来一下？俺准备好了。', 'One more? I am ready this time.'],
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
  { line: ['蟠桃是好东西。可惜是给俺练功用的，不是解馋的。', 'IP are wonderful. Shame they are for training, not snacking.'] },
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
  { line: ['石头里很黑。可俺一直知道外头有人等。', 'It was dark inside the rock. But I always knew someone was waiting outside.'] },
  { line: ['俺出来那天，山都响了一声。', 'The day I came out, the whole mountain cracked.'] },
  { line: ['脚底下这块石头还是热的。', 'The rock under my feet is still warm.'] },
  { line: ['俺身上的金光，是练出来的，不是画上去的。', 'This gold glow is earned, not painted on.'] },
  { line: ['俺额头上这个印，你猜是什么意思？', 'This mark on my forehead. Guess what it means?'] },
  { line: ['俺的尾巴比昨天长了一点。真的。', 'My tail is a little longer than yesterday. Really.'] },
  { line: ['今天俺想学点新的。', 'I want to learn something new today.'] },
  { line: ['修炼不累。等人才累。', 'Training is not tiring. Waiting is.'] },
  { line: ['练一天是一天，俺不贪多。', 'One day at a time. I am not greedy.'] },
  { line: ['你按一下修炼，俺这边可是真的在使劲。', 'You tap once. On my side, I am really putting my back into it.'] },
  { line: ['俺练功的时候，你听见声音了吗？', 'When I train, do you hear it?'] },
  { line: ['功夫不骗人。练了就是练了。', 'Kung fu does not lie. Done is done.'] },
  { line: ['等俺会翻筋斗云，第一个带你。', 'When I learn the cloud somersault, you ride first.'] },
  { line: ['金箍棒在哪儿？俺还没见着。', 'Where is the golden staff? I have not seen it yet.'] },
  { line: ['七十二变，俺现在会零变。', 'Seventy-two transformations. I currently know zero.'] },
  { line: ['俺每练一回，就更像俺自己一点。', 'Every session, I get a little more like myself.'] },
  { line: ['俺是被一位一位召唤者带大的。', 'I am raised by Summoners, one after another.'] },
  { line: ['每位召唤者都在俺身上留了点东西。', 'Every Summoner leaves a little something in me.'] },
  { line: ['你教的和前头那位教的不一样。俺都要。', 'What you teach is different from the last one. I will take both.'] },
  { line: ['俺去了下一家，也还记得你。', 'When I move on, I will still remember you.'] },
  { line: ['传下去不是送走，是让俺接着长。', 'Passing me on is not giving me away. It is letting me keep growing.'] },
  { line: ['你是第几位带俺的？俺心里有数。', 'Which Summoner are you? I keep count.'] },
  { line: ['俺的脾气，是你们一点点问出来的。', 'My temper? You all shaped it, one question at a time.'] },
  { line: ['修炼完俺会问你一个字。好好答。', 'After training I will ask you one word. Answer well.'] },
  { line: ['AI 是什么？俺只知道俺会长大。', 'What is an AI? All I know is that I grow.'] },
  { line: ['别人写好的话，俺不爱说。俺说俺自己的。', 'I do not like saying lines others wrote. I say my own.'] },
  { line: ['俺在学说话。说得不好你别笑。', 'I am learning to talk. Do not laugh if I get it wrong.'] },
  { line: ['等俺真开了口，头一句先叫你。', 'When I truly find my voice, the first word is your name.'] },
  { line: ['以后演短剧，俺要演主角。', 'When the short dramas come, I am playing the lead.'] },
  { line: ['演戏那天，你得坐第一排。', 'On opening day, you sit in the front row.'] },
  { line: ['他们说俺是 AI 演员。俺先把猴当好。', 'They say I am an AI actor. First I will be a good monkey.'] },
  { line: ['镜头在哪儿？俺先摆个样子。', 'Where is the camera? Let me strike a pose.'] },
  { line: ['俺练的每一天，以后都演得出来。', 'Every day I train will show on screen one day.'] },
  { line: ['俺的戏，是你们一起教出来的。', 'My acting comes from all of you together.'] },
  { line: ['蟠桃园在哪个方向？俺闻闻。', 'Which way is the peach garden? Let me sniff.'] },
  { line: ['一个蟠桃，够俺练一阵子。', 'One IP keeps me training for a while.'] },
  { line: ['俺数过了，你的蟠桃俺一个没偷。', 'I counted. I have not stolen a single one of your IP.'] },
  { line: ['蟠桃留着练功，别乱花。', 'Save your IP for training. Do not waste them.'] },
  { line: ['俺梦见过一棵结满桃的树。', 'I dreamed of a tree heavy with peaches.'] },
  { line: ['你去洞府看过他们了吗？', 'Have you been to the Den to see them?'] },
  { line: ['洞府里那几个，都是俺兄弟。对他们好点。', 'Those ones in the Den are my brothers. Be good to them.'] },
  { line: ['仙境里还有好多石头没裂开。', 'Plenty of rocks in the realms have not cracked open yet.'] },
  { line: ['每块石头里都有一个俺。', 'There is a me inside every rock.'] },
  { line: ['你带朋友来，俺兄弟就多一个家。', 'Bring a friend, and one more of my brothers gets a home.'] },
  { line: ['说好的事要做到。俺们猴子最讲这个。', 'Keep your word. We monkeys care about that most.'] },
  { line: ['别让下一位召唤者等太久。', 'Do not keep the next Summoner waiting.'] },
  { line: ['石灵是俺小时候。无极大圣是俺以后。', 'Stoneborn is me as a child. The Limitless Sage is me someday.'] },
  { line: ['大闹天宫？那是后头的事。', 'Havoc in heaven? That comes later.'] },
  { line: ['斗战悟空长什么样？俺也想看看。', 'What does Battle Wukong look like? I want to see too.'] },
  { line: ['俺现在够不着云。再练练。', 'I cannot reach the clouds yet. More training.'] },
  { line: ['瀑布一直在响，俺听惯了。', 'The waterfall never stops. I am used to it.'] },
  { line: ['那座桥上刚才有人走过去了。', 'Someone just crossed that bridge.'] },
  { line: ['石头缝里长了一棵小草。', 'A little blade of grass is growing in the crack.'] },
  { line: ['有只蝴蝶……算了，不追。', 'A butterfly... never mind. Not chasing it.'] },
  { line: ['风里有松树味儿。', 'The wind smells of pine.'] },
  { line: ['雾起来了，山不见了一半。', 'The mist is up. Half the mountain is gone.'] },
  { line: ['那边石柱上有个影子，像只老猴。', 'There is a shadow on that pillar. Looks like an old monkey.'] },
  { line: ['挠挠。……舒服。', 'Scratch, scratch. ...Nice.'] },
  { line: ['俺蹲累了，换只脚。', 'My leg is tired. Switching feet.'] },
  { line: ['嗯……俺在想事情。', 'Hmm... I am thinking.'] },
  { line: ['你在看什么？看俺？', 'What are you looking at? Me?'] },
  { line: ['俺没走神。', 'I was not daydreaming.'] },
  { line: ['你来了，这儿就不冷清。', 'With you here, this place is less lonely.'] },
  { line: ['俺等你半天了。', 'I have been waiting for you.'] },
  { line: ['你不在的时候，俺就数石头。', 'When you are gone, I count rocks.'] },
  { line: ['今天也要来看俺啊。', 'Come see me today too.'] },
  { line: ['你要是忙，俺就自己待会儿。', 'If you are busy, I will keep myself company.'] },
  { line: ['俺不说话的时候，也在看着你。', 'Even when I am quiet, I am watching you.'] },
  { line: ['星星出来了。俺数到哪儿了？', 'The stars are out. Where was I in my count?'], when: 'night' },
  { line: ['月亮照着，石头是凉的。', 'Moonlight. The rock has gone cold.'], when: 'night' },
  { line: ['这么晚还来看俺。行，俺陪你。', 'Visiting me this late. Fine. I will stay up with you.'], when: 'night' },
  { line: ['夜里练不了功，俺就琢磨白天学的。', 'No training at night. I go over what I learned today.'], when: 'night' },
  { line: ['去睡吧。俺守着。', 'Go to sleep. I will keep watch.'], when: 'night' },
  { line: ['太阳刚上山头，俺就醒了。', 'The sun just cleared the ridge and I was already up.'], when: 'morning' },
  { line: ['早上的山是金色的，跟俺一个色。', 'The mountain is gold in the morning. Same colour as me.'], when: 'morning' },
  { line: ['早起的猴子有桃吃。', 'The early monkey gets the peach.'], when: 'morning' },
  { line: ['新的一天。俺又能长一分。', 'A new day. I get to grow a little more.'], when: 'morning' },
]
/** 现在这个钟点能说的闲话（hour 是北京时间的小时） */
export function chatterLines(hour: number): Line[] {
  const night = hour >= 23 || hour < 5, morning = hour >= 5 && hour < 10
  return CHATTER.filter(c => !c.when || (c.when === 'night' ? night : morning)).map(c => c.line)
}
