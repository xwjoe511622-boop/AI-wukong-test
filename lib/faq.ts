import { COMPANION_REWARD, INHERITANCE_FEE_PCT, PAYMENT_WINDOW_HOURS, PREHEAT, RESERVATION_CUTOFF_MINUTES, VALID_USER_MIN_PEACH } from './game-data'

/**
 * 常见疑问：按「用户会在哪儿卡住」分组，一问一答，两三句说清楚。都是 [中文, 英文]。
 * 悟空百科按故事讲规则，这里按「我遇到了什么」讲——用户出问题时来这里找。
 * 数字都从规则配置里取，规则改了这里跟着变。
 */
type Pair = [string, string]
export type FaqGroup = { id: string; title: Pair; items: { q: Pair; a: Pair }[] }
const H = PAYMENT_WINDOW_HOURS, FEE = INHERITANCE_FEE_PCT, MIN = VALID_USER_MIN_PEACH, CUT = RESERVATION_CUTOFF_MINUTES, G1 = COMPANION_REWARD.generation1

export const FAQ: FaqGroup[] = [
  { id: 'summon', title: ['召唤', 'Summoning'], items: [
    { q: ['怎么参与召唤？', 'How do I summon?'], a: [`点底部「召唤」，进入想去的仙境，在截止前点「召唤」并确认。之后不需要再操作，到点系统自动匹配。`, `Tap Summon at the bottom, enter a realm, then tap Summon and confirm before the cutoff. After that there is nothing more to do: the system matches automatically on the hour.`] },
    { q: ['几点匹配？什么时候截止？', 'When is matching, and when is the cutoff?'], a: [`七个仙境每天北京时间 11:00 到 17:00 依次匹配，每个仙境一个整点。匹配前 ${CUT} 分钟截止召唤。每天 19:00 开放第二天的召唤。`, `The seven realms match one after another from 11:00 to 17:00 Beijing time, one realm per hour. Summoning closes ${CUT} minutes before each match. Tomorrow's rounds open at 19:00.`] },
    { q: ['一天能召唤几次？', 'How many times can I summon per day?'], a: ['每个仙境每天一轮，一轮只能参与一次。七个仙境可以分别参与。', 'Each realm has one round a day, and you can join a round once. You can join each of the seven realms separately.'] },
    { q: ['没匹配上，蟠桃会退吗？', 'If I am not matched, do I get my Peaches back?'], a: ['会。召唤时暂扣的召唤蟠桃，没匹配上就全额退回，在「召唤记录」里会标「已返还」。', 'Yes. The Peaches held when you summon are returned in full if there is no match. The summon record will say Returned.'] },
    { q: ['为什么召唤按钮是灰的？', 'Why is the Summon button greyed out?'], a: ['常见原因：这一轮已经截止或已经参与过；蟠桃不够暂扣；USDT 不够支付本轮修炼值。按钮上方会写明是哪一种。', 'Usually one of: the round is closed or you already joined; not enough Peaches to hold; not enough USDT for this round. The line above the button says which.'] },
  ] },
  { id: 'pay', title: ['支付', 'Payment'], items: [
    { q: ['召唤成功后要做什么？', 'What do I do after I am matched?'], a: [`在 ${H} 小时内完成支付结算：把本轮修炼值（USDT）付给传承人。入口在首页待办、通知和「我的 → 进行中的交易」。`, `Settle within ${H} hour${H > 1 ? 's' : ''}: pay this round's value in USDT to the keeper. You will find it in the home to-dos, in notifications, and under Me → Open trades.`] },
    { q: ['逾期没付会怎样？', 'What if I miss the payment window?'], a: ['这次召唤作废，暂扣的召唤蟠桃不退，会转给传承人。记录里显示「召唤成功 · 逾期未支付」。', 'The summon is cancelled and the held Peaches are not returned: they go to the keeper. The record shows Matched · Payment overdue.'] },
    { q: ['我付了，对方一直不确认收款怎么办？', 'I paid, but the keeper has not confirmed. What now?'], a: ['保留交易页面截图和支付时间，在本页「提交问题」里反馈。交易记录以平台系统为准。', 'Keep a screenshot of the trade page and the time you paid, then use Submit a question on this page. Platform records are final.'] },
  ] },
  { id: 'train', title: ['修炼', 'Training'], items: [
    { q: ['每天都要修炼吗？', 'Do I have to train every day?'], a: ['要。每只悟空每天进它的修炼室按住修炼一次。修炼了才有当天的修炼加成。', 'Yes. Each Wukong needs one press-and-hold in its training hall every day. Only trained days earn growth.'] },
    { q: ['漏了一天会怎样？能补吗？', 'What if I miss a day? Can I make it up?'], a: ['那一天没有修炼加成，不扣蟠桃，也不能补。修炼值按实际修炼的天数算。', 'That day earns no growth and costs no Peaches, and it cannot be made up. Value is counted by the days you actually trained.'] },
    { q: ['修炼值是怎么算的？', 'How is the value calculated?'], a: ['修炼增长 = 修炼值 × 本阶段加成 × 已修炼天数 ÷ 总天数。修炼室的「修炼详情」里能看到每天涨多少、期满多少、到手多少。', 'Growth = value × the stage rate × days trained ÷ total days. Training details in the hall show the daily gain, the end value and what you receive.'] },
    { q: ['为什么按住修炼没反应？', 'Why does holding to train do nothing?'], a: ['要按住不放直到运功完成，中途松手不算。如果按钮是灰的，多半是蟠桃不够这次修炼。', 'Keep holding until it completes; letting go early does not count. If the button is grey, you probably do not have enough Peaches for this session.'] },
  ] },
  { id: 'pass', title: ['传承', 'Passing on'], items: [
    { q: ['什么时候传承？要我操作吗？', 'When does passing on happen? Do I need to act?'], a: ['修炼周期结束后自动进入传承，系统为悟空匹配下一位召唤者。对方支付后，你核实到账并点「确认收款」。', 'It starts automatically when the training cycle ends: the system finds the next Summoner. Once they pay, check the payment and tap Confirm receipt.'] },
    { q: ['手续费怎么收？', 'How is the fee charged?'], a: [`只对修炼增长收 ${FEE}%，不对原修炼值收。比如增长 60 USDT，手续费 3 USDT。`, `${FEE}% of the growth only, never of the original value. For example, on 60 USDT of growth the fee is 3 USDT.`] },
    { q: ['承接人逾期不付怎么办？', 'What if the successor does not pay in time?'], a: ['对方暂扣的召唤蟠桃会转给你，你的悟空第二天优先匹配，不需要你操作。', 'Their held summon Peaches go to you, and your Wukong gets priority in the next day\'s matching. You do not need to do anything.'] },
  ] },
  { id: 'asset', title: ['资产', 'Assets'], items: [
    ...(PREHEAT ? [{ q: ['体验蟠桃和蟠桃有什么区别？', 'What is the difference between Trial Peaches and Peaches?'] as Pair, a: ['体验蟠桃和体验 USDT 用于预热期的召唤与修炼，不能转账。蟠桃和 USDT 是真实资产：USDT 来自充值，蟠桃可以用 USDT 购买，也可以转给别人。', 'Trial Peaches and Trial USDT are for summoning and training before launch and cannot be transferred. Peaches and USDT are real assets: USDT comes from deposits, Peaches can be bought with USDT and sent to others.'] as Pair }] : []),
    { q: ['怎么充值？', 'How do I deposit?'], a: ['「我的」页面点「充值」，输入数量，在钱包里确认。充的是 BSC 链上的 USDT，钱包里需要少量 BNB 作矿工费。', 'On the Me page tap Deposit, enter an amount and confirm in your wallet. Deposits are USDT on BSC; you need a little BNB for gas.'] },
    { q: ['怎么购买蟠桃？', 'How do I buy Peaches?'], a: ['「我的」页面点「购买蟠桃」，用 USDT 购买，1 蟠桃 = 1 USDT，立即到账。', 'On the Me page tap Buy. Peaches cost 1 USDT each and arrive instantly.'] },
    { q: ['转账要注意什么？', 'What should I know about transfers?'], a: ['转的是蟠桃，转给对方的钱包地址。转出后无法撤回，请核对地址。请勿私下向任何个人转 USDT。', 'You transfer Peaches to another wallet address. Transfers cannot be undone, so check the address. Never send USDT privately to anyone.'] },
    { q: ['「暂扣」是什么意思？', 'What does On hold mean?'], a: ['参与召唤时先扣下的召唤蟠桃。没匹配上全额退回；匹配成功，悟空进猴舍时才真正扣除。', 'Peaches set aside when you summon. They are returned in full if there is no match, and only spent when your Wukong moves into the Den.'] },
  ] },
  { id: 'team', title: ['团队', 'Team'], items: [
    { q: ['怎么邀请别人？', 'How do I invite someone?'], a: ['「我的 → 我的团队」里复制邀请链接或邀请码发给对方。对方通过它进来，就成为你的同行者。', 'Under Me → My Team, copy your invite link or code and send it. Anyone who joins through it becomes your Ally.'] },
    { q: ['同行者与部族成员有什么区别？', 'What is the difference between Allies and Clan members?'], a: [`你直接邀请的人是同行者，同行奖励只算这一代（${G1}%）。同行者再邀请的人，连同更深的层级，都属于你的部族。`, `People you invite directly are Allies; the Ally reward covers only that one generation (${G1}%). Everyone they invite, and deeper, belongs to your Clan.`] },
    { q: ['什么是有效用户？', 'What is an active user?'], a: [`持有不少于 ${MIN} 个蟠桃才算有效用户。未达标的成员不产生奖励，自己未达标也不能拿奖励。`, `Someone holding at least ${MIN} Peaches. Members below that earn you no rewards, and you earn none while you are below it.`] },
    { q: ['为什么看不到奖励？', 'Why do I see no rewards?'], a: ['奖励在成员实际完成传承、产生修炼增长之后才有。部族奖励还需要有效同行者数和部族有效成员数同时达标。奖励全部返 USDT。', 'Rewards appear only after a member completes a pass-on with growth. Clan rewards also need enough active Allies and active Clan members. All rewards are paid in USDT.'] },
  ] },
  { id: 'account', title: ['账户', 'Account'], items: [
    { q: ['换了钱包，资产还在吗？', 'If I switch wallets, are my assets still there?'], a: ['钱包地址就是你的身份。换一个钱包地址等于换了一个账户，原来的资产还在原来的地址下，切回去就能看到。', 'Your wallet address is your identity. A different address is a different account. Your assets stay with the original address: switch back to see them.'] },
    { q: ['怎么切换语言？', 'How do I change the language?'], a: ['首页左上角的地球图标，或者「我的 → 设置」。', 'Tap the globe at the top left of Home, or go to Me → Settings.'] },
    { q: ['有人私信我说是客服，可信吗？', 'Someone messaged me claiming to be support. Can I trust them?'], a: ['不要信。客服不会主动私信你，不会索要私钥、助记词，也不会让你向个人转账。只通过本页的入口联系客服。', 'No. Support never messages you first, never asks for your private key or seed phrase, and never asks you to send funds to a person. Only contact support through this page.'] },
  ] },
]

/** 提交问题时可选的问题类型 */
export const ISSUE_TYPES: Pair[] = [['召唤 / 匹配', 'Summoning / matching'], ['支付 / 确认收款', 'Payment / confirming receipt'], ['修炼', 'Training'], ['传承', 'Passing on'], ['充值 / 购买 / 转账', 'Deposit / buy / transfer'], ['团队 / 奖励', 'Team / rewards'], ['账户 / 钱包', 'Account / wallet'], ['其他', 'Other']]
/** 人工服务的链接（Telegram、在线客服等）和提交问题的接口：部署时配置；没配就如实显示「尚未开通」 */
export const SUPPORT_URL = process.env.NEXT_PUBLIC_SUPPORT_URL ?? ''
export const SUPPORT_HOURS = process.env.NEXT_PUBLIC_SUPPORT_HOURS ?? ''
export const SUPPORT_API = process.env.NEXT_PUBLIC_SUPPORT_API ?? ''
