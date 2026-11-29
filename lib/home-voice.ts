import type { DailyTodo } from './home'

/**
 * 首页上的小石猴替召唤者盯着今天的事：有事就开口提醒，点他说的话直接去办。
 * 他不报具体时间（精确的倒计时在下面的今日待办里），只分「提醒」和「催」两种口气。
 * 每句都是 [中文, 英文]。
 */
type Line = [string, string]
export type MonkeyMood = 'calm' | 'rush' | 'happy' | 'sleepy'
export type MonkeySay = { line: Line; href?: string; mood: MonkeyMood; connect?: boolean }

/** 剩下不到这么久就改成催的口气 */
const SOON_MS = 15 * 60_000
const soon = (todo: DailyTodo, now: number) => todo.until !== undefined && todo.until - now < SOON_MS

/** 现在该说的话，最要紧的排在最前面 */
export function monkeyLines(todos: DailyTodo[], now: number, guest: boolean): MonkeySay[] {
  if (guest) return [{ line: ['你先连上钱包，俺才知道你是谁。', 'Connect your wallet first, so I know who you are.'], mood: 'calm', connect: true }]
  const by = Object.fromEntries(todos.map(t => [t.kind, t])) as Partial<Record<DailyTodo['kind'], DailyTodo>>
  const out: (MonkeySay & { rank: number })[] = []
  const add = (rank: number, todo: DailyTodo, mood: MonkeyMood, zh: string, en: string) => out.push({ rank, line: [zh, en], href: todo.href, mood })
  const { summon, pay, train, receive } = by
  if (summon?.live) add(0, summon, 'rush', '别走，马上出结果。', 'Stay here. The result is coming.')
  if (pay?.status === 'todo') {
    if (pay.warn) add(1, pay, 'rush', '该付账了，可你的钱不够。', 'Payment is due, and you are short.')
    else if (soon(pay, now)) add(1, pay, 'rush', '再不付，就来不及了。快去！', 'Pay now or it will be too late. Go!')
    else add(3, pay, 'calm', '有只悟空等着你付账呢，别拖。', 'A Wukong is waiting on your payment. Do not stall.')
  }
  if (receive?.status === 'todo') add(2, receive, 'calm', '承接人把钱付了，该你点一下确认。', 'The successor has paid. Your turn to confirm.')
  if (train?.status === 'todo') {
    if (train.warn) add(4, train, 'calm', '该修炼了，可蟠桃不够。', 'Time to train, but you are out of Peaches.')
    else add(4, train, 'calm', '有悟空今天还没练。过了今天，可就补不回来了。', 'One of yours has not trained today. Miss it and it is gone.')
  }
  if (summon?.status === 'todo' && !summon.live) {
    if (soon(summon, now)) add(5, summon, 'rush', '这一轮快截止了，你还没召唤。', 'This round is closing and you have not summoned.')
    else add(6, summon, 'calm', '今天还没召唤，去看看？', 'No summon yet today. Take a look?')
  }
  if (out.length) return out.sort((a, b) => a.rank - b.rank)
  // 没有要办的：说说在等什么，或者让召唤者歇着
  const waits: MonkeySay[] = []
  if (pay?.status === 'wait') waits.push({ line: ['钱付了，等对方确认。不急。', 'You have paid. Waiting on them. No rush.'], href: pay.href, mood: 'calm' })
  if (receive?.status === 'wait') waits.push({ line: ['你的悟空在找下一位召唤者，等着就行。', 'Your Wukong is finding its next Summoner. Just wait.'], href: receive.href, mood: 'calm' })
  if (summon?.status === 'wait') waits.push({ line: ['已经报上名了，到点就匹配。', 'You are in. Matching runs on the hour.'], href: summon.href, mood: 'calm' })
  if (waits.length) return waits
  const idle = todos.every(t => t.status === 'none')
  return [idle
    ? { line: ['这儿还空着。去召唤你的第一只悟空吧。', 'Nothing here yet. Go summon your first Wukong.'], href: '/world', mood: 'calm' }
    : { line: ['今天的事都办完了。歇着吧，明天俺再叫你。', 'All done for today. Rest. I will call you tomorrow.'], mood: 'happy' }]
}

/** 点他时说的闲话 */
export const POKES: Line[] = [['干嘛？', 'What?'], ['俺在呢。', 'I am here.'], ['别戳了，有话直说。', 'Stop poking. Say it.'], ['再戳俺可咬人了。', 'Poke me again and I bite.']]
