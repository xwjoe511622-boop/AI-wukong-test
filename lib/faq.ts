import { AI_CUSTODY_FEE_PCT, GAS_FEE_PCT, COMPANION_REWARD, TRIBE_REWARD, PAYMENT_MINUTES, RESERVATION_CUTOFF_MINUTES } from './game-data'

/**
 * 常见疑问：按「用户会在哪儿卡住」分组，一问一答，两三句说清楚。都是 [中文, 英文]。
 * 悟空百科按故事讲规则，这里按「我遇到了什么」讲——用户出问题时来这里找。
 * 数字都从规则配置里取，规则改了这里跟着变。
 */
type Pair = [string, string]
export type FaqGroup = { id: string; title: Pair; items: { q: Pair; a: Pair }[] }
const CUT = RESERVATION_CUTOFF_MINUTES, G1 = COMPANION_REWARD.generation1, G2 = COMPANION_REWARD.generation2, T = Object.values(TRIBE_REWARD), CUSTODY = AI_CUSTODY_FEE_PCT
const GAS = GAS_FEE_PCT

export const FAQ: FaqGroup[] = [
  { id: 'summon', title: ['召唤', 'Summoning'], items: [
    { q: ['怎么参与召唤？', 'How do I summon?'], a: [`点底部「召唤」，进入想去的仙境，在截止前点「召唤」并确认报名。召唤开启后，须在 5 分钟内点「确认召唤」才参与匹配（不分先后），5 分钟到统一公布结果；未确认召唤的，视为自动放弃本轮召唤资格，所投入的蟠桃自动失效，不予退还；已确认但未匹配成功的，所投入的蟠桃全额退还。`, `Tap Summon at the bottom, enter a realm, then tap Summon and confirm before the cutoff to sign up. When summoning opens, tap "Confirm summon" within 5 minutes to join the match (order does not matter); results come out when the 5 minutes end. If you do not tap in time you are not matched and the held summon IP is forfeited.`] },
    { q: ['几点匹配？什么时候截止？', 'When is matching, and when is the cutoff?'], a: [`七个仙境每天北京时间 11:00 到 17:00 依次匹配，每个仙境一个整点。匹配前 ${CUT} 分钟截止召唤。每天 19:00 开放第二天的召唤。`, `The seven realms match one after another from 11:00 to 17:00 Beijing time, one realm per hour. Summoning closes ${CUT} minutes before each match. Tomorrow's rounds open at 19:00.`] },
    { q: ['一天能召唤几次？', 'How many times can I summon per day?'], a: ['每个仙境每天一轮，一轮只能参与一次。七个仙境可以分别参与。', 'Each realm has one round a day, and you can join a round once. You can join each of the seven realms separately.'] },
    { q: ['没匹配上，蟠桃会退吗？', 'If I am not matched, do I get my IP back?'], a: ['已经点了「确认召唤」但没匹配上的，召唤时暂扣的蟠桃全额退回，在「召唤记录」里会标「已返还」。召唤开启后 5 分钟内没有点「确认召唤」的，视为自动放弃本轮召唤资格，所投入的蟠桃自动失效，不予退还。', 'If you tapped Confirm summon but were not matched, the IP held for the summon is returned in full and the summon record will say Returned. If you did not tap Confirm summon within 5 minutes of opening, you give up this round and the IP you put in expires and is not refunded.'] },
    { q: ['为什么召唤按钮是灰的？', 'Why is the Summon button greyed out?'], a: ['常见原因：这一轮已经截止或已经参与过；蟠桃不够暂扣；USDT 不够支付本轮修炼值。按钮上方会写明是哪一种。', 'Usually one of: the round is closed or you already joined; not enough IP to hold; not enough USDT for this round. The line above the button says which.'] },
  ] },
  { id: 'pay', title: ['支付', 'Payment'], items: [
    { q: ['召唤成功后要做什么？', 'What do I do after I am matched?'], a: [`在 ${PAYMENT_MINUTES} 分钟内（本轮召唤周期结束前）完成支付结算：把本轮修炼值（USDT）付给传承人。入口在首页待办、通知和「我的 → 进行中的交易」。`, `Settle within ${PAYMENT_MINUTES} minutes (before the round ends): pay this round's value in USDT to the keeper. You will find it in the home to-dos, in notifications, and under Me → Open trades.`] },
    { q: ['逾期没付会怎样？', 'What if I miss the payment window?'], a: ['这次召唤作废，暂扣的召唤蟠桃不退，会转给传承人。记录里显示「召唤成功 · 逾期未支付」。第 2 次违约起暂停召唤；只停召唤，修炼、收款、打款不受影响。停用期间完成一次打款，立即解除并清零违约次数。', 'The summon is cancelled and the held IP are not returned: they go to the keeper. The record shows Matched · Payment overdue. From the 2nd miss, summoning is paused. Only summoning stops: training, receiving and paying still work. Completing one payment lifts the pause and resets the count.'] },
    { q: ['我付了，对方一直不确认收款怎么办？', 'I paid, but the keeper has not confirmed. What now?'], a: ['保留交易页面截图和支付时间，在本页「提交问题」里反馈。交易记录以平台系统为准。', 'Keep a screenshot of the trade page and the time you paid, then use Submit a question on this page. Platform records are final.'] },
  ] },
  { id: 'train', title: ['修炼', 'Training'], items: [
    { q: ['每天都要修炼吗？', 'Do I have to train every day?'], a: ['要。每只悟空每天进它的修炼室按住修炼一次。修炼了才有当天的修炼加成。', 'Yes. Each Wukong needs one press-and-hold in its training hall every day. Only trained days earn growth.'] },
    { q: ['漏了一天会怎样？能补吗？', 'What if I miss a day? Can I make it up?'], a: ['悟空停在原来的进度等你，收益不扣，只是晚一天完成：要修满规定的天数才算修炼完成。完成后延期几天，就缴几天的修炼蟠桃作为延期罚款，缴清后才进入传承匹配。召唤了悟空分身的不会漏修。', 'Your Wukong waits where it stopped. You lose no earnings; it just finishes a day later, because it must complete all its days. Once it is done, you pay one day of training IP for each day of delay as a late fee, and only then does it enter pass-on matching. With AI auto-training you never miss a day.'] },
    { q: ['什么是悟空分身？', 'What is the Wukong Double?'] as Pair, a: [`悟空化出一道由 AI 驱动的分身，也就是你的专属 AI Agent，替你修完余下的天数：每日准时运功、自动完成，之后不用每天再来。不管之前自己修了几天，只要还有没修的天数，随时都能召唤。余下天数的修炼蟠桃在召唤时一次扣完；传承结算时，收这只悟空全部修炼增长的 ${CUSTODY}% 作为 AI Agent 服务费，不管之前自己修了几天。召唤后连续修满，不会再延期；之前已经延期的天数照样要缴罚款。AI Agent 只负责按时修炼，不会提高修炼加成。石灵只修炼一天，没有悟空分身。`, `Wukong projects an AI-driven double, your personal AI Agent, which trains on time every day until the remaining days are done, so you need not come back daily. The IP for the remaining days is charged at once; when it is passed on, ${CUSTODY}% of its total growth is charged as the AI Agent service fee, however many days you trained yourself. Days already missed are not made up. The AI Agent only keeps training on schedule; it does not raise the growth rate. Stone Spirit trains for one day only, so it has no AI Agent training.`] as Pair },
    { q: ['修炼值是怎么算的？', 'How is the value calculated?'], a: ['修炼增长 = 修炼值 × 本阶段加成 × 已修炼天数 ÷ 总天数。修炼室的「修炼详情」里能看到每天涨多少、期满多少、到手多少。', 'Growth = value × the stage rate × days trained ÷ total days. Training details in the hall show the daily gain, the end value and what you receive.'] },
    { q: ['为什么按住修炼没反应？', 'Why does holding to train do nothing?'], a: ['要按住不放直到运功完成，中途松手不算。如果按钮是灰的，多半是蟠桃不够这次修炼。', 'Keep holding until it completes; letting go early does not count. If the button is grey, you probably do not have enough IP for this session.'] },
  ] },
  { id: 'pass', title: ['传承', 'Passing on'], items: [
    { q: ['什么时候传承？要我操作吗？', 'When does passing on happen? Do I need to act?'], a: ['修炼周期结束后自动进入传承，系统为悟空匹配下一位召唤者。对方支付后，你核实到账并点「确认收款」。', 'It starts automatically when the training cycle ends: the system finds the next Summoner. Once they pay, check the payment and tap Confirm receipt.'] },
    { q: ['手续费怎么收？', 'How is the fee charged?'], a: [`用过「悟空分身」的悟空，传承时收它全部修炼增长的 ${CUSTODY}% 作为 AI Agent 服务费，比如增长 60 USDT，AI Agent 服务费 3 USDT；自己每天修炼的不收。另外，平台对召唤收取 Gas 费：召唤的悟空传承后有利润，收利润的 ${GAS}%，扣蟠桃（1 蟠桃 = 1 USDT），蟠桃不够的部分从这次到账的 USDT 里扣，每一笔都记在资产明细里。同行奖励、部族奖励不收。`, `A Wukong that used Clone Training pays ${CUSTODY}% of its total growth as the AI fee — on 60 USDT of growth, 3 USDT; training it yourself costs nothing extra. Separately, the platform charges a Gas fee on summons: ${GAS}% of a Wukong's profit when it is passed on, paid in IP (1 IP = 1 USDT); whatever your IP cannot cover comes out of the USDT you just received. Every charge is listed in your asset history. Ally and Clan rewards carry no Gas fee.`] },
    { q: ['承接人逾期不付怎么办？', 'What if the successor does not pay in time?'], a: ['对方暂扣的召唤蟠桃会转给你，你的悟空第二天优先匹配，不需要你操作。', 'Their held summon IP go to you, and your Wukong gets priority in the next day\'s matching. You do not need to do anything.'] },
  ] },
  { id: 'asset', title: ['资产', 'Assets'], items: [
    { q: ['怎么充值？', 'How do I deposit?'], a: ['「我的」页面点「充值」，复制你的专属充值地址（和你的账户绑定），从任何钱包或交易所转入 BSC（BEP-20）网络的 USDT，区块确认后自动到账，最低 10 USDT。只支持 BSC 网络的 USDT，转错网络或币种会丢失。从钱包转出时，钱包里需要少量 BNB 作矿工费。', 'On the Me page tap Deposit and copy your personal deposit address (linked to your account). Send USDT on BSC (BEP-20) from any wallet or exchange; it is credited automatically after block confirmations. Minimum 10 USDT. Only USDT on BSC is supported: funds sent on another network or in another token will be lost. Sending from a wallet needs a little BNB for gas.'] },
    { q: ['怎么购买蟠桃？', 'How do I buy IP?'], a: ['「我的」页面点「购买蟠桃」，用 USDT 购买，1 蟠桃 = 1 USDT，立即到账。', 'On the Me page tap Buy. IP cost 1 USDT each and arrive instantly.'] },
    { q: ['转账要注意什么？', 'What should I know about transfers?'], a: ['只能转蟠桃，USDT 不能转账。只能转给你部族里的人，按对方的 UID 转，数量须为 10 的倍数，转出时要输入支付密码。转出后无法撤回，请核对 UID。', 'Only IP can be transferred, not USDT. You can only send it to people in your tribe, by their UID, in multiples of 10 and confirm with your payment PIN. Transfers cannot be undone, so check the UID.'] },
    { q: ['「暂扣」是什么意思？', 'What does On hold mean?'], a: ['参与召唤时先扣下的召唤蟠桃。没匹配上全额退回；匹配成功，悟空进洞府时才真正扣除。', 'IP set aside when you summon. They are returned in full if there is no match, and only spent when your Wukong moves into the Den.'] },
  ] },
  { id: 'team', title: ['团队', 'Team'], items: [
    { q: ['怎么邀请别人？', 'How do I invite someone?'], a: ['「我的 → 我的团队」里复制邀请链接或邀请码发给对方。对方通过它进来，就成为你的同行者。', 'Under Me → My Team, copy your invite link or code and send it. Anyone who joins through it becomes your Ally.'] },
    { q: ['同行者与部族成员有什么区别？', 'What is the difference between Allies and Clan members?'], a: [`你直接邀请的人（一代同行者）和他们再邀请的人（二代同行者）都是同行者：同行奖励一代 ${G1}%、二代 ${G2}%，按成员修炼利润发 USDT。第三代起是部族成员，没有同行奖励，但计入你的部族。`, `People you invite directly (Gen 1 Allies) and the people they invite (Gen 2 Allies) are your Allies: ${G1}% on Gen 1 and ${G2}% on Gen 2, paid in USDT from their profit. From the third generation down they are Clan members: no Ally reward, but they count towards your Clan.`] },
    { q: ['部族等级怎么升？', 'How do I move up Clan ranks?'], a: [`有效一代同行者人数和部族有效成员人数要同时达标：${T.map((t, i) => `${['一阶部族', '二阶部族', '三阶部族'][i]}：一代同行者 ${t.direct} 人、团队 ${t.members} 人，奖励 ${t.rate}%`).join('；')}。`, `You need enough active Gen 1 Allies and active Clan members at the same time: ${T.map((t, i) => `Rank ${['I', 'II', 'III'][i]}: ${t.direct} Gen 1 Allies and ${t.members} in the team, ${t.rate}%`).join('; ')}.`] },
    { q: ['部族奖励为什么有时比本阶比例少？', 'Why is my Clan reward sometimes below my tier rate?'], a: [`同一条线上，你和这位成员之间如果已经有人入阶，他先拿他那一阶的比例，你只拿自己比例超出的部分。比如你是三阶 ${T[2].rate}%，线上有一位二阶 ${T[1].rate}%，这一单你拿 ${T[2].rate - T[1].rate}%。线上有人与你同阶或更高时，这一单没有部族奖励。同行奖励不受影响。`, `On one line, if someone between you and the member already holds a rank, they take their rate first and you get only what your rate adds on top. For example, at Rank III (${T[2].rate}%) with a Rank II (${T[1].rate}%) on the line, you get ${T[2].rate - T[1].rate}% on that pass-on. If someone on the line has your rank or higher, there is no Clan reward for it. Ally rewards are not affected.`] },
    { q: ['什么是有效用户？', 'What is an active user?'], a: ['每天 18:00 结算一次，周期为前一天 18:00 至当天 18:00。本周期内召唤过一次悟空（成功或失败都算），或洞府里持有至少 1 只悟空（修炼中、等待传承都算），就是有效用户。未达标的成员不产生奖励，自己未达标也不能拿奖励。', 'Settled daily at 18:00, covering 18:00 yesterday to 18:00 today. You are active if you summoned at least once in that cycle (win or lose), or hold at least one Wukong in your Cave (training or awaiting handover). Inactive members earn you no rewards, and you earn none while inactive.'] },
    { q: ['为什么看不到奖励？', 'Why do I see no rewards?'], a: ['奖励在成员实际完成传承、产生修炼利润之后才有。部族奖励还需要有效一代同行者人数和部族有效成员数同时达标，并扣除线上已发的比例。奖励全部发 USDT。', 'Rewards appear only after a member completes a pass-on with growth. Clan rewards also need enough active Gen 1 Allies and active Clan members, minus what is already paid on the line. All rewards are paid in USDT.'] },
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
