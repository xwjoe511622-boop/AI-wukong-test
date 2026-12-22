import type { ProductState } from './product-state'

/**
 * 新手流程：从零到第一只悟空开始修炼的 5 步。
 * 首页进度卡、悟空百科「新手流程」、客服中心的流程卡片都用这一份，改这里三处一起变。
 * done：按用户真实存档判断这一步做没做过，做过就打勾，不用用户自己点。
 */
export type GuideStepId = 'deposit' | 'buy' | 'summon' | 'pay' | 'train'
export type GuideStep = {
  id: GuideStepId
  title: [string, string]
  /** 首页进度卡圆点下的短名 */
  short: string
  /** 一两句说明 */
  text: [string, string]
  /** 能直接去操作的步骤才有按钮 */
  href?: string
  cta?: [string, string]
  done: (s: ProductState) => boolean
}

const deposited = (s: ProductState) => s.records.some(r => r.kind === 'deposit' && r.status !== 'confirming' && r.status !== 'failed')
const bought = (s: ProductState) => s.records.some(r => r.kind === 'recharge')
const hasWukong = (s: ProductState) => s.contracts.length > 0 || s.history.length > 0

export const GUIDE_STEPS: GuideStep[] = [
  { id: 'deposit', short: '充值', title: ['充值 USDT', 'Deposit USDT'], text: ['在「我的 → 乾坤袋」点充值，把 BSC 链上的 USDT 转进来。', 'In Me → Bag tap Deposit and send USDT on BSC.'], href: '/me/wallet?mode=deposit', cta: ['去充值', 'Deposit'],
    // 已经买过蟠桃、召唤过的，肯定充过值
    done: s => deposited(s) || s.usdt > 0 || bought(s) || s.entries.length > 0 || hasWukong(s) },
  { id: 'buy', short: '买蟠桃', title: ['购买蟠桃', 'Buy IP'], text: ['用 USDT 购买蟠桃，1 蟠桃 = 1 USDT。召唤和每天修炼都用蟠桃。', 'Buy IP with USDT, 1 IP = 1 USDT. Summoning and daily training use IP.'], href: '/me/wallet?mode=buy', cta: ['去购买', 'Buy'],
    done: s => bought(s) || s.balance > 0 || s.entries.length > 0 || hasWukong(s) },
  { id: 'summon', short: '召唤', title: ['参与召唤', 'Join a summon'], text: ['到召唤页选一个阶段，截止前点「召唤」报名。建议从石灵开始熟悉流程。', 'Pick a stage on the Summon page and join before the cutoff. Stone Spirit is a good start.'], href: '/world', cta: ['去召唤', 'Summon'],
    done: s => s.entries.length > 0 || hasWukong(s) },
  { id: 'pay', short: '确认打款', title: ['确认召唤并打款', 'Confirm and pay'], text: ['开启后 10 分钟内点「确认召唤」；召唤成功的，在本轮结束前给传承人打款，对方确认后悟空进洞府。', 'Tap Confirm summon within 10 minutes of opening. If matched, pay the keeper before the round ends; your Wukong enters the cave once they confirm.'], href: '/me/trades', cta: ['看交易', 'Trades'],
    done: hasWukong },
  { id: 'train', short: '修炼', title: ['每天修炼', 'Train daily'], text: ['到洞府给悟空修炼，每天一次，修炼越多盈利越多。', 'Train your Wukong in the cave once a day; more training, more growth.'], href: '/house', cta: ['去洞府', 'Cave'],
    done: s => s.contracts.some(c => c.completed > 0) || s.history.length > 0 },
]

/** 每一步做没做；current = 第一个没做的（都做完了就是 -1） */
export function guideProgress(s: ProductState | null | undefined) {
  const done = GUIDE_STEPS.map(step => !!s && step.done(s))
  return { done, count: done.filter(Boolean).length, current: done.indexOf(false) }
}

/** 客服中心：问到这些问题时，回答下面附上流程卡片，并把对应那一步高亮 */
export const GUIDE_FOR_ANSWER: Record<string, GuideStepId | null> = { flow: null, start: null, what: null, deposit: 'deposit', buy: 'buy', join: 'summon', pay: 'pay', confirm: 'pay', train: 'train' }
