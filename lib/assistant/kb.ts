/**
 * AI 悟空小助手的题库：整个 DApp 的问答，中英文各一份。
 * 每条有：标准问法 q、回答 a、匹配用的关键词 keys（中英文、近义说法都写上）、可选的跳转按钮 links。
 * 数字尽量从 game-data 读，规则改了这里跟着变；改规则时记得同步这里的文字。
 * 以后接大模型，这份题库就是它的知识库。
 */
import { AI_CUSTODY_FEE_PCT, CAST_WINDOW_MINUTES, CLOSED_LEVELS, GAS_FEE_PCT, OPEN_LEVELS, PAYMENT_MINUTES, RESERVATION_CUTOFF_MINUTES, SUMMON_BONUS, TRIBE_REWARD, COMPANION_REWARD } from '../game-data'
import { DEPOSIT_MIN_CENTS, WITHDRAW_MIN_CENTS, DEPOSIT_CONFIRMATIONS } from '../deposit'

export type Pair = [string, string]
export type KbLink = { label: Pair; href: string }
export type KbEntry = { id: string; q: Pair; a: Pair; keys: string[]; links?: KbLink[] }

/** 英文阶段名 STONE SPIRIT → Stone Spirit */
export const titleCase = (s: string) => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())
const first = OPEN_LEVELS[0], last = OPEN_LEVELS[OPEN_LEVELS.length - 1]
const openNames = OPEN_LEVELS.map(l => l.name).join('、')
const openNamesEn = OPEN_LEVELS.map(l => titleCase(l.nameEn)).join(', ')
const closedNames = CLOSED_LEVELS.map(l => l.name).join('、')
const closedNamesEn = CLOSED_LEVELS.map(l => titleCase(l.nameEn)).join(' and ')
const hh = (h: number) => `${String(h).padStart(2, '0')}:00`
const DEP_MIN = DEPOSIT_MIN_CENTS / 100, WD_MIN = WITHDRAW_MIN_CENTS / 100
const T1 = TRIBE_REWARD.level1, T2 = TRIBE_REWARD.level2, T3 = TRIBE_REWARD.level3

/** 常用跳转 */
export const GO = {
  world: { label: ['去召唤', 'Go summon'], href: '/world' },
  house: { label: ['去洞府', 'Go to the cave'], href: '/house' },
  deposit: { label: ['去充值', 'Deposit'], href: '/me/wallet?mode=deposit' },
  buy: { label: ['购买蟠桃', 'Buy IP'], href: '/me/wallet?mode=buy' },
  transfer: { label: ['去转账', 'Transfer'], href: '/me/wallet?mode=transfer' },
  withdraw: { label: ['去提现', 'Withdraw'], href: '/me/wallet?mode=withdraw' },
  trades: { label: ['交易记录', 'Trades'], href: '/me/trades' },
  summons: { label: ['召唤记录', 'Summon records'], href: '/me/summons' },
  ledger: { label: ['资产明细', 'Asset history'], href: '/me/ledger' },
  team: { label: ['我的团队', 'My team'], href: '/me/companions' },
  tribe: { label: ['部族', 'Tribe'], href: '/me/tribe' },
  rewards: { label: ['奖励明细', 'Rewards'], href: '/me/rewards' },
  ranking: { label: ['排行榜', 'Ranking'], href: '/me/ranking' },
  security: { label: ['设置', 'Settings'], href: '/me/security' },
  wiki: { label: ['悟空百科', 'Encyclopedia'], href: '/me/encyclopedia' },
  notice: { label: ['公告中心', 'Announcements'], href: '/me/announcements' },
  human: { label: ['联系人工客服', 'Contact live support'], href: '#human' },
} satisfies Record<string, KbLink>

export const KB: KbEntry[] = [
  // ───────── 入门 ─────────
  { id: 'what', q: ['AI 悟空是什么？', 'What is AI Wukong?'], keys: ['ai悟空是什么', '这是什么', '介绍一下', '怎么玩', '玩法', '新手', '入门', 'what is ai wukong', 'how to play', 'introduce', 'beginner'],
    a: [`AI 悟空是一款悟空养成 DApp：在仙境「召唤」一只悟空并向上一位持有人打款，悟空进洞府后每天修炼，修满后「传承」给下一位召唤者，由对方打款给你。全程用 BSC 链上的 USDT 和平台积分「蟠桃」结算。新手建议先看「悟空百科」。`, `AI Wukong is a Wukong-raising DApp: summon a Wukong in a realm and pay its previous holder, train it daily in your cave, then pass it on to the next summoner, who pays you. Everything settles in USDT on BSC and the platform points called IP (peaches). New here? Start with the Encyclopedia.`], links: [GO.wiki, GO.world] },
  { id: 'flow', q: ['完整流程是怎样的？', 'What is the full flow?'], keys: ['流程', '步骤', '顺序', '全流程', '怎么操作', 'flow', 'steps', 'process'],
    a: [`一只悟空的流程：① 参与召唤（开启前 ${RESERVATION_CUTOFF_MINUTES} 分钟截止）→ ② 开启后 ${CAST_WINDOW_MINUTES} 分钟内点「确认召唤」→ ③ 公布结果，成功的在本轮结束前打款 → ④ 悟空入洞府，每天修炼 → ⑤ 修满后等待传承 → ⑥ 承接人打款，你确认收款。`, `One Wukong's life: ① join a summon (closes ${RESERVATION_CUTOFF_MINUTES} min before opening) → ② tap Confirm summon within ${CAST_WINDOW_MINUTES} min of opening → ③ results; if matched, pay before the round ends → ④ the Wukong enters your cave; train daily → ⑤ once done it waits to be passed on → ⑥ the receiver pays and you confirm receipt.`], links: [GO.world] },
  { id: 'start', q: ['新手第一步做什么？', 'What should a beginner do first?'], keys: ['第一步', '刚来', '刚注册', '怎么开始', '开始', 'get started', 'first step', 'new user'],
    a: ['先连接钱包，再到「我的」设置 6 位支付密码；然后充值 USDT、购买少量蟠桃，就可以去召唤页参与一轮召唤了。建议从石灵开始熟悉流程。', 'Connect your wallet, set a 6-digit payment PIN in Me, deposit USDT and buy a few IP, then join a summon. Stone Spirit is a good place to learn the flow.'], links: [GO.deposit, GO.world] },
  { id: 'connect', q: ['怎么连接钱包？', 'How do I connect my wallet?'], keys: ['连接钱包', '登录', '钱包连接', '连不上', '登陆', 'connect wallet', 'login', 'log in', 'sign in'],
    a: ['在钱包 App（如 TokenPocket、OKX、MetaMask）的内置浏览器里打开本站，点首页或「我的」里的「连接钱包」并在钱包里确认即可。钱包地址就是你的账户身份。', 'Open this site in your wallet app\'s browser (TokenPocket, OKX, MetaMask…), tap Connect wallet on Home or Me and approve in the wallet. Your wallet address is your account.'] },
  { id: 'peach', q: ['蟠桃是什么？', 'What is IP (peach)?'], keys: ['蟠桃是什么', '蟠桃有什么用', '蟠桃用途', '桃子', 'peach', 'ip是什么', 'what is ip'],
    a: ['蟠桃是平台积分，1 蟠桃 = 1 USDT。用于：参与召唤（暂扣召唤蟠桃）、每日修炼、召唤悟空分身、在团队内转账，以及 Gas 费抵扣。用 USDT 购买，立即到账。', 'IP (peaches) are platform points, 1 IP = 1 USDT. They pay for summons (held), daily training, the Wukong Double, transfers within your team and Gas fees. Buy them with USDT instantly.'], links: [GO.buy] },
  { id: 'chain', q: ['用的是哪条链？', 'Which chain is used?'], keys: ['哪条链', '什么链', 'bsc', 'bep20', 'bep-20', '币安链', 'chain', 'network'],
    a: ['BNB Smart Chain（BSC），USDT 为 BEP-20 标准。不要用 TRC-20、ERC-20 等其他网络转账，转错会丢失。', 'BNB Smart Chain (BSC); USDT is BEP-20. Never send via TRC-20, ERC-20 or other networks — funds sent on the wrong network are lost.'] },

  // ───────── 仙境与召唤 ─────────
  { id: 'realms', q: ['有哪些仙境？', 'Which realms are there?'], keys: ['仙境', '阶段', '几个仙境', '哪些阶段', '等级', 'realm', 'realms', 'stage', 'stages'],
    a: [`共七个阶段。目前开放 ${OPEN_LEVELS.length} 个：${openNames}${CLOSED_LEVELS.length ? `；${closedNames}暂未开放` : ''}。阶段越高，修炼值越大、修炼天数越长、修炼加成越高。可以直接问我某个阶段，比如「灵猴几点开」。`, `Seven stages in total; ${OPEN_LEVELS.length} are open: ${openNamesEn}${CLOSED_LEVELS.length ? `. ${closedNamesEn} are not open yet` : ''}. Higher stages have larger amounts, longer training and higher growth. Ask me about one, e.g. "When does Spirit Monkey open?"`], links: [GO.world] },
  { id: 'time', q: ['每天几点召唤？', 'What time are summons?'], keys: ['几点', '召唤时间', '开启时间', '几点开', '开放时间', '几点截止', '截止参与', 'what time', 'schedule', 'open time', 'opening time'],
    a: [`每天北京时间 ${hh(first.summonHour)} 到 ${hh(last.summonHour)}，每个开放的仙境一个整点依次开启：${OPEN_LEVELS.map(l => `${l.name} ${hh(l.summonHour)}`).join('、')}。开启前 ${RESERVATION_CUTOFF_MINUTES} 分钟截止参与；每天 19:00 开放第二天的召唤。`, `Daily (UTC+8) from ${hh(first.summonHour)} to ${hh(last.summonHour)}, one open realm per hour: ${OPEN_LEVELS.map(l => `${titleCase(l.nameEn)} ${hh(l.summonHour)}`).join(', ')}. Joining closes ${RESERVATION_CUTOFF_MINUTES} min before each opens; the next day's rounds open at 19:00.`], links: [GO.world] },
  { id: 'join', q: ['怎么参与召唤？', 'How do I join a summon?'], keys: ['参与召唤', '怎么召唤', '报名', '预约', '怎么参加', '召唤怎么', 'join', 'how to summon', 'sign up', 'reserve'],
    a: [`点底部「召唤」，进入想去的仙境，截止前点「参与召唤」，勾选「我已知晓」后点「确认参与」，系统会暂扣该阶段的召唤蟠桃。然后记得开启后 ${CAST_WINDOW_MINUTES} 分钟内回来点「确认召唤」。`, `Tap Summon at the bottom, open a realm and, before the cutoff, tap Join, tick "I understand" and confirm. The stage's summon IP is held. Then come back within ${CAST_WINDOW_MINUTES} min of opening to tap Confirm summon.`], links: [GO.world] },
  { id: 'confirm', q: ['确认召唤是什么？', 'What is Confirm summon?'], keys: ['确认召唤', '点确认', '要再点', '再点一次', '法阵', '仪式', 'confirm summon', 'confirm', 'ritual'],
    a: [`召唤开启后，召唤页会出现全屏法阵和倒计时，须在 ${CAST_WINDOW_MINUTES} 分钟内点「确认召唤」才参与匹配，不分先后；${CAST_WINDOW_MINUTES} 分钟到统一公布结果。开启前 10 分钟、1 分钟和开启时都会通知你。`, `When the round opens, the summon page shows a magic circle and a countdown. Tap Confirm summon within ${CAST_WINDOW_MINUTES} min to enter matching (order doesn't matter); results come out when the ${CAST_WINDOW_MINUTES} min end. You get reminders 10 min and 1 min before, and at opening.`], links: [GO.world] },
  { id: 'missed', q: ['没点确认召唤会怎样？', 'What if I miss Confirm summon?'], keys: ['没确认', '忘了确认', '错过确认', '没点确认', '忘了点确认', '忘了点', '忘记点', '没来得及', '错过了', '没赶上', '失效', '还能退吗', 'missed', 'forgot to confirm', 'did not confirm', 'expired'],
    a: ['未在规定时间内完成确认，将视为自动放弃本轮召唤资格，所投入的蟠桃自动失效，不予退还。召唤记录里会显示「未确认召唤 · 蟠桃已失效」。', 'If you don\'t confirm in time, you give up this round and the IP you put in expires and is not refunded. The summon record shows "Not confirmed · IP expired".'], links: [GO.summons] },
  { id: 'refund', q: ['没匹配上蟠桃会退吗？', 'Is my IP refunded if not matched?'], keys: ['退', '退还', '返还', '没匹配', '没匹配上', '匹配失败', '没抢到', '失败', 'refund', 'returned', 'not matched', 'failed'],
    a: ['已经点了「确认召唤」但没匹配上的，暂扣的蟠桃全额退还，召唤记录标「已返还」。没在时间内确认的，蟠桃失效不退。', 'If you confirmed but weren\'t matched, the held IP is refunded in full (marked Returned). If you didn\'t confirm in time, the IP expires and is not refunded.'], links: [GO.summons] },
  { id: 'result', q: ['什么时候知道结果？', 'When do I see the result?'], keys: ['结果', '公布', '成功了吗', '匹配结果', '有没有成功', 'result', 'matched yet', 'did i win'],
    a: [`开启后第 ${CAST_WINDOW_MINUTES} 分钟统一公布，例如石灵 11:00 开启、11:0${CAST_WINDOW_MINUTES} 公布。结果会推送通知，也能在召唤页和「召唤记录」看到。`, `Results come out ${CAST_WINDOW_MINUTES} min after opening (e.g. Stone Spirit opens 11:00, results 11:0${CAST_WINDOW_MINUTES}). You get a notification; also see the summon page and Summon records.`], links: [GO.summons] },
  { id: 'times-a-day', q: ['一天能召唤几次？', 'How many summons per day?'], keys: ['几次', '多少次', '次数', '能召唤几', '多个仙境', 'how many times', 'per day', 'several'],
    a: [`每个仙境每天一轮，一轮只能参与一次；${OPEN_LEVELS.length} 个开放的仙境可以分别参与。`, `Each realm runs one round a day and you can join it once; you may join each of the ${OPEN_LEVELS.length} open realms.`] },
  { id: 'grey', q: ['召唤按钮为什么是灰的？', 'Why is the summon button grey?'], keys: ['灰', '点不了', '按不了', '不能召唤', '召唤不了', '按钮灰', 'grey', 'gray', 'disabled', "can't summon", 'cannot summon'],
    a: ['常见原因：这一轮已截止或已参与过；蟠桃不够暂扣；USDT 不够支付本轮修炼值；该阶段未开放；或因违约被暂停召唤。按钮上方会写明是哪一种。', 'Usually: the round is closed or you already joined; not enough IP to hold; not enough USDT for the round; the stage isn\'t open; or summoning is paused after missed payments. The page says which.'], links: [GO.buy, GO.deposit] },
  { id: 'cost', q: ['召唤要多少钱？', 'How much does a summon cost?'], keys: ['多少钱', '要多少', '费用', '花多少', '召唤蟠桃', '暂扣多少', '门槛', '最少', 'cost', 'how much', 'price', 'fee to summon'],
    a: [`每个阶段需要：召唤蟠桃（参与时暂扣）+ 一笔修炼值 USDT（召唤成功后打给传承人）。${OPEN_LEVELS.map(l => `${l.name}：召唤 ${l.summonCost} 蟠桃，修炼值 ${l.rangeMin}–${l.rangeMax} USDT`).join('；')}。`, `Each stage needs summon IP (held when you join) plus the Wukong's value in USDT (paid to the holder if matched). ${OPEN_LEVELS.map(l => `${titleCase(l.nameEn)}: ${l.summonCost} IP, ${l.rangeMin}–${l.rangeMax} USDT`).join('; ')}.`], links: [GO.world] },
  { id: 'closed', q: [`${closedNames || '高阶仙境'}什么时候开放？`, 'When do the closed realms open?'], keys: ['未开放', '没开放', '什么时候开放', '天命', '无极', '天命大圣', '无极大圣', 'not open', 'coming soon', 'destiny', 'limitless'],
    a: [`${closedNames || '高阶仙境'}暂未开放，开放时间以公告为准。`, `${closedNamesEn || 'Higher realms'} are not open yet; watch the announcements for the date.`], links: [GO.notice] },
  { id: 'nitian', q: ['逆天行是什么？', 'What is Nitian?'], keys: ['逆天行', '隐藏', '三界之外', '隐藏仙境', 'nitian', 'hidden realm'],
    a: ['「逆天行」是隐藏仙境，位于三界之外，目前只作展示，还不能召唤。', 'Nitian is a hidden realm beyond the Three Realms. It is for display only and cannot be summoned yet.'] },
  { id: 'bonus', q: ['召唤有奖励吗？', 'Is there a summon bonus?'], keys: ['召唤奖励', '累计召唤', '额外奖励', '5000', '500 蟠桃', 'summon bonus', 'bonus'],
    a: [`有一次性奖励：你召唤的悟空修炼值累计达到 ${SUMMON_BONUS.thresholdUsdt.toLocaleString('en-US')} USDT，额外奖励 ${SUMMON_BONUS.peach} 蟠桃。`, `A one-time bonus: when the Wukongs you've summoned reach ${SUMMON_BONUS.thresholdUsdt.toLocaleString('en-US')} USDT in total value, you get ${SUMMON_BONUS.peach} IP.`] },

  // ───────── 打款与违约 ─────────
  { id: 'pay', q: ['召唤成功后要做什么？', 'What do I do after a successful summon?'], keys: ['成功后', '召唤成功', '打款', '付款', '支付', '怎么付', '去哪付', 'pay', 'payment', 'after success', 'how to pay'],
    a: [`在本轮结束前（结果公布后 ${PAYMENT_MINUTES} 分钟内，例如石灵 12:00 前）把本轮修炼值 USDT 付给传承人：从首页待办、通知或「交易记录」进入，核对收款方用户名、UID，输入支付密码完成。`, `Before the round ends (${PAYMENT_MINUTES} min after results, e.g. Stone Spirit by 12:00) pay the round's value in USDT to the holder: open it from Home tasks, notifications or Trades, check the payee's name and UID, and enter your PIN.`], links: [GO.trades, GO.deposit] },
  { id: 'deadline', q: ['打款时限是多久？', 'What is the payment deadline?'], keys: ['时限', '多久内', '多长时间', '几点前', '截止打款', '打款截止', '打款时间', '付款时间', '打款多久', '多久付', '多久打款', 'deadline', 'time limit', 'how long to pay'],
    a: [`本轮结束前，即开启后 1 小时：${OPEN_LEVELS.map(l => `${l.name} ${hh(l.summonHour + 1)} 前`).join('、')}。`, `By the end of the round, one hour after opening: ${OPEN_LEVELS.map(l => `${titleCase(l.nameEn)} by ${hh(l.summonHour + 1)}`).join(', ')}.`], links: [GO.trades] },
  { id: 'overdue', q: ['逾期没打款会怎样？', 'What if I pay late?'], keys: ['逾期', '没付', '没打款', '超时', '违约', '晚了', '来不及付', 'late', 'overdue', 'missed payment', 'default'],
    a: ['逾期即违约：这次召唤作废，暂扣的召唤蟠桃转给对方。第 2 次违约起会暂停召唤（只停召唤，修炼、收款、打款照常）。暂停期间完成一次打款，立即恢复并清零违约次数。', 'Late payment is a default: the summon is void and your held IP goes to the other side. From the 2nd default, summoning is paused (training, receiving and paying still work). Completing any payment lifts it and resets the count.'], links: [GO.trades] },
  { id: 'ban', q: ['召唤被暂停了怎么办？', 'My summoning is paused. What now?'], keys: ['暂停', '停用', '封', '封号', '被封', '禁止召唤', '不能召唤了', 'paused', 'banned', 'suspended', 'blocked'],
    a: ['召唤暂停只影响召唤，修炼、收款、打款、转账、提现都照常。完成任意一笔打款即可立即恢复并清零违约次数。召唤页顶部的提示会写明情况，有疑问请联系客服。', 'A pause only stops summoning; training, receiving, paying, transfers and withdrawals still work. Completing any payment restores it and resets the count. The notice on the summon page explains more; contact support with questions.'], links: [GO.human] },
  { id: 'pin', q: ['支付密码是什么？怎么设置？', 'What is the payment PIN?'], keys: ['支付密码', '交易密码', '6位', '六位', '设置密码', '密码忘了', '忘记密码', '改密码', 'pin', 'payment pin', 'password', 'forgot pin'],
    a: ['支付密码是 6 位数字，打款、转账、提现都要输入；第一次使用时会让你设置，也可以在「我的 → 设置」里修改。连续输错 5 次锁定 30 分钟。它和钱包密码、助记词无关，平台不会向你索要钱包密码或助记词。', 'The payment PIN is 6 digits, needed to pay, transfer and withdraw. You set it on first use or in Me → Settings. 5 wrong tries lock it for 30 min. It is not your wallet password or seed phrase — we never ask for those.'], links: [GO.security] },
  { id: 'payee', q: ['怎么确认收款方是对的？', 'How do I check the payee?'], keys: ['收款方', '对方是谁', '付给谁', '收款人', '核对', 'payee', 'who to pay', 'recipient'],
    a: ['确认支付框里会写明收款方的「用户名」「UID」和「地址」（缩写），金额放大显示在最上面。核对无误后再输入支付密码。', 'The confirm box shows the payee\'s username, UID and short address, with the amount large at the top. Check them before entering your PIN.'] },
  { id: 'paid-not-confirmed', q: ['我付了，对方一直不确认收款怎么办？', 'I paid but the holder hasn\'t confirmed.'], keys: ['不确认', '没确认收款', '对方不确认', '一直不确认', '付了没反应', 'not confirmed', 'hasn\'t confirmed', 'no confirmation'],
    a: ['先保留交易页面截图和支付时间，然后联系人工客服处理。交易记录以平台系统为准。', 'Keep a screenshot of the trade page and the payment time, then contact live support. Trade records follow the platform system.'], links: [GO.trades, GO.human] },
  { id: 'insufficient-usdt', q: ['USDT 不够打款怎么办？', 'Not enough USDT to pay?'], keys: ['usdt不够', '余额不足', '钱不够', '不够付', 'insufficient', 'not enough usdt', 'low balance'],
    a: ['先去充值 USDT（BSC 网络），到账后再完成打款。请注意本轮结束前必须付完，否则算违约。', 'Deposit USDT on BSC first, then pay. You must pay before the round ends or it counts as a default.'], links: [GO.deposit, GO.trades] },

  // ───────── 修炼 ─────────
  { id: 'train', q: ['每天都要修炼吗？', 'Do I need to train every day?'], keys: ['修炼', '每天', '每日修炼', '怎么修炼', '按住修炼', '运功', 'train', 'training', 'daily', 'cultivate'],
    a: ['要。每只悟空每天进它的修炼室按住「按住修炼」一次，扣当天的修炼蟠桃。修满规定天数才进入传承。不想每天来，可以召唤悟空分身代修。', 'Yes. Open each Wukong\'s room daily and hold the Train button once, paying that day\'s IP. It must train the full number of days before it can be passed on. Don\'t want to come daily? Summon the Wukong Double.'], links: [GO.house] },
  { id: 'days', q: ['修炼要几天？', 'How many days of training?'], keys: ['几天', '多少天', '天数', '周期', '多久', '修满', 'how many days', 'how long', 'cycle', 'duration'],
    a: [`${OPEN_LEVELS.map(l => `${l.name} ${l.cycleDays} 天`).join('、')}${CLOSED_LEVELS.length ? `（${CLOSED_LEVELS.map(l => `${l.name} ${l.cycleDays} 天`).join('、')}，暂未开放）` : ''}。从召唤成功那一刻起，每 24 小时算一天。`, `${OPEN_LEVELS.map(l => `${titleCase(l.nameEn)} ${l.cycleDays} days`).join(', ')}. Each day is 24 hours from the moment the summon succeeded.`] },
  { id: 'miss-train', q: ['漏修一天会怎样？', 'What if I miss a day of training?'], keys: ['漏', '漏修', '忘了修炼', '没修炼', '断了', '补', '补修', '延期', '罚款', 'miss a day', 'missed training', 'skip', 'late fee', 'penalty'],
    a: ['悟空停在原来的进度等你，修炼加成不扣，只是晚一天完成。修满后延期了几天，就缴几天的修炼蟠桃作为延期罚款，缴清后才进入传承匹配。召唤了悟空分身的不会漏修。', 'Your Wukong waits where it was; growth isn\'t reduced, it just finishes a day later. When done, pay one day of training IP per day of delay as a late fee before it can be matched. With the Wukong Double you never miss a day.'], links: [GO.house] },
  { id: 'growth', q: ['修炼加成是多少？怎么算？', 'How is growth calculated?'], keys: ['加成', '增长', '怎么算', '计算', '能涨多少', '修炼值', 'growth', 'rate', 'calculate', 'how much grows'],
    a: [`修炼增长 = 修炼值 × 本阶段加成 × 已修炼天数 ÷ 总天数。各阶段加成：${OPEN_LEVELS.map(l => `${l.name} ${l.growthRate}%`).join('、')}。修炼室的「修炼详情」能看到每天的变化。这是规则说明，不代表任何收益承诺。`, `Growth = value × stage rate × days trained ÷ total days. Rates: ${OPEN_LEVELS.map(l => `${titleCase(l.nameEn)} ${l.growthRate}%`).join(', ')}. See Training details in the room. This describes the rules and is not a promise of returns.`] },
  { id: 'train-cost', q: ['修炼要花多少蟠桃？', 'How much IP does training cost?'], keys: ['修炼蟠桃', '修炼费用', '每天花', '修炼要多少', 'training cost', 'daily cost'],
    a: [`每日修炼蟠桃：${OPEN_LEVELS.map(l => `${l.name} ${l.cultivationCost}`).join('、')}（单位：蟠桃/天）。`, `Daily training IP: ${OPEN_LEVELS.map(l => `${titleCase(l.nameEn)} ${l.cultivationCost}`).join(', ')} (IP per day).`], links: [GO.buy] },
  { id: 'hold-not-work', q: ['按住修炼没反应？', 'Holding Train does nothing?'], keys: ['没反应', '按不动', '修炼不了', '按住没用', 'not working', 'no response', 'nothing happens'],
    a: ['要按住不放直到运功完成，中途松手不算。按钮是灰的，多半是蟠桃不够这次修炼，或今天已经修过了。', 'Keep holding until the training finishes; letting go early doesn\'t count. If it\'s grey, you likely lack IP or already trained today.'], links: [GO.buy] },
  { id: 'double', q: ['什么是悟空分身？', 'What is the Wukong Double?'], keys: ['分身', '悟空分身', '托管', '代修', '自动修炼', 'ai agent', 'agent', 'double', 'clone', 'auto train'],
    a: [`悟空分身是你的专属 AI Agent：召唤后替你修完余下的天数，每日准时运功，不用每天再来。不管之前自己修了几天，只要还有没修的天数随时都能召唤。余下天数的修炼蟠桃召唤时一次扣完；传承结算时收这只悟空全部修炼增长的 ${AI_CUSTODY_FEE_PCT}% 作为 AI Agent 服务费。召唤后不可撤回，不会提高修炼加成；石灵只修一天，没有分身。`, `The Wukong Double is your AI Agent: once summoned it trains the remaining days for you, on time every day. You can summon it any day while days remain. The remaining days' IP is paid up front; at settlement, ${AI_CUSTODY_FEE_PCT}% of the Wukong's total growth is charged as the AI Agent fee. It can't be undone and doesn't raise growth; Stone Spirit (1 day) has none.`], links: [GO.house] },
  { id: 'double-where', q: ['悟空分身按钮在哪？', 'Where is the Wukong Double button?'], keys: ['分身在哪', '找不到分身', '没有分身', '分身按钮', '召唤分身', 'where is double', 'no double button'],
    a: ['在洞府 → 某只悟空的修炼室，「按住修炼」下面的金色卡片「召唤分身」。石灵、已修满、或当天已修完最后一天时不显示。', 'In the cave → a Wukong\'s training room, the gold "Summon clone" card under the Train button. It\'s hidden for Stone Spirit, finished Wukongs, or when today was the last day and you already trained.'], links: [GO.house] },

  // ───────── 传承与费用 ─────────
  { id: 'pass', q: ['什么时候传承？要我操作吗？', 'When is my Wukong passed on?'], keys: ['传承', '什么时候传承', '出手', '修满后', '什么时候卖', '等待传承', '待召唤', 'pass on', 'inherit', 'after training'],
    a: ['修满且延期罚款缴清后，悟空自动进入「待召唤」，在同阶段下一轮匹配承接人。对方付款后，你核实到账再点「确认收款」即可。', 'Once trained (and any late fee paid) your Wukong waits for the next round of its stage to match a receiver. After they pay, check it arrived and tap Confirm receipt.'], links: [GO.house, GO.trades] },
  { id: 'receive', q: ['怎么确认收款？', 'How do I confirm receipt?'], keys: ['确认收款', '收款', '收到钱', '到账', 'confirm receipt', 'received', 'receive payment'],
    a: ['承接人付款后，首页待办和通知会提醒你；进入交易详情核实 USDT 已到账，点「确认收款」。确认后完成结算。', 'When the receiver pays, Home tasks and notifications remind you. Open the trade, check the USDT arrived and tap Confirm receipt to settle.'], links: [GO.trades] },
  { id: 'receiver-late', q: ['承接人逾期不付怎么办？', 'What if the receiver pays late?'], keys: ['承接人不付', '对方不付', '对方逾期', '对方违约', 'receiver late', 'buyer did not pay'],
    a: ['对方暂扣的召唤蟠桃会转给你，你的悟空次日优先匹配，不需要你操作。', 'Their held IP goes to you and your Wukong gets priority matching the next day; nothing to do on your side.'] },
  { id: 'fees', q: ['有哪些手续费？', 'What fees are there?'], keys: ['手续费', '费用', '扣多少', 'gas', 'gas费', '服务费', '抽成', 'fee', 'fees', 'commission', 'charge'],
    a: [`两种：① Gas 费：召唤的悟空传承后有利润，收利润的 ${GAS_FEE_PCT}%，先扣蟠桃，不够的从这次到账的 USDT 扣；② AI Agent 服务费：用过悟空分身的，收全部修炼增长的 ${AI_CUSTODY_FEE_PCT}%。同行奖励、部族奖励不收费；提现暂不收手续费。每一笔都记在资产明细里。`, `Two: ① Gas fee: ${GAS_FEE_PCT}% of the profit when your Wukong is passed on, taken from IP first, then from the USDT received; ② AI Agent fee: ${AI_CUSTODY_FEE_PCT}% of total growth if you used the Wukong Double. Rewards aren't charged; withdrawals are free for now. Every item is in Asset history.`], links: [GO.ledger] },

  // ───────── 资产 ─────────
  { id: 'deposit', q: ['怎么充值？', 'How do I deposit?'], keys: ['充值', '充钱', '入金', '存钱', '转入', '充u', '充usdt', '怎么充', 'deposit', 'top up', 'add funds', 'fund'],
    a: [`「我的」页面点「充值」，复制你的专属充值地址（和你的账户绑定），从任何钱包或交易所转入 BSC（BEP-20）网络的 USDT，${DEPOSIT_CONFIRMATIONS} 个区块确认后自动到账，最低 ${DEP_MIN} USDT。只支持 BSC 网络的 USDT，转错网络或币种会丢失；从钱包转出需要少量 BNB 作矿工费。`, `In Me tap Deposit and copy your personal deposit address. Send USDT on BSC (BEP-20) from any wallet or exchange; it arrives after ${DEPOSIT_CONFIRMATIONS} confirmations. Minimum ${DEP_MIN} USDT. Only BSC USDT is supported — other networks or tokens are lost. Sending from a wallet needs a little BNB for gas.`], links: [GO.deposit] },
  { id: 'deposit-missing', q: ['充值了还没到账？', 'My deposit hasn\'t arrived.'], keys: ['没到账', '还没到', '充值没到', '到账慢', '充值失败', 'not arrived', 'deposit missing', 'pending deposit'],
    a: [`链上需要 ${DEPOSIT_CONFIRMATIONS} 个区块确认，一般几分钟。请确认：转的是 BSC（BEP-20）网络的 USDT、地址和页面上的专属地址一致、金额不低于 ${DEP_MIN} USDT。都没问题仍未到账，带上交易哈希联系人工客服。`, `It needs ${DEPOSIT_CONFIRMATIONS} block confirmations, usually a few minutes. Check: USDT on BSC (BEP-20), the exact deposit address, at least ${DEP_MIN} USDT. Still missing? Contact live support with the transaction hash.`], links: [GO.human] },
  { id: 'wrong-network', q: ['转错网络了怎么办？', 'I sent on the wrong network.'], keys: ['转错', '错网络', 'trc20', 'erc20', 'trc', 'erc', '其他币', 'wrong network', 'wrong token', 'wrong chain'],
    a: ['只支持 BSC（BEP-20）网络的 USDT。用其他网络或其他币种转入的资产无法自动入账，可能丢失。请立即带上交易哈希联系人工客服说明情况。', 'Only USDT on BSC (BEP-20) is supported; funds sent another way can\'t be credited and may be lost. Contact live support right away with the transaction hash.'], links: [GO.human] },
  { id: 'buy', q: ['怎么购买蟠桃？', 'How do I buy IP?'], keys: ['购买蟠桃', '买蟠桃', '买桃', '兑换蟠桃', '换蟠桃', 'buy ip', 'buy peach', 'get ip'],
    a: ['「我的」页面点「购买蟠桃」，用 USDT 余额购买，1 蟠桃 = 1 USDT，立即到账。', 'In Me tap Buy IP and pay with your USDT balance, 1 IP = 1 USDT, credited instantly.'], links: [GO.buy] },
  { id: 'transfer', q: ['怎么转账？', 'How do I transfer?'], keys: ['转账', '转给', '转蟠桃', '送蟠桃', '给别人', '转赠', 'transfer', 'send ip', 'send to'],
    a: ['只能转蟠桃，USDT 不能转账。「我的 → 转账」填对方的 7 位 UID，数量须为 10 的倍数，核对后输入支付密码转出；只能转给团队里的人，不能转给自己。转出后无法撤回，请核对 UID。', 'Only IP can be transferred, not USDT. In Me → Transfer enter the 7-digit UID, an amount in multiples of 10, check, then enter your PIN. Only people in your team can receive; not yourself. Transfers can\'t be undone.'], links: [GO.transfer] },
  { id: 'transfer-usdt', q: ['USDT 能转账吗？', 'Can I transfer USDT?'], keys: ['usdt转账', '转usdt', '转u', 'u能转吗', 'transfer usdt', 'send usdt'],
    a: ['不能。转账只支持蟠桃；USDT 可以提现到你的 BSC 地址。', 'No. Only IP can be transferred; USDT can be withdrawn to your BSC address.'], links: [GO.withdraw] },
  { id: 'transfer-fail', q: ['为什么转账失败？', 'Why did my transfer fail?'], keys: ['转账失败', '转不了', '不能接收', '转不出去', 'transfer failed', "can't transfer"],
    a: ['常见原因：UID 不是 7 位数字或填错；对方暂时不能接收蟠桃（不在你的团队里）；数量不是 10 的倍数；蟠桃余额不足；支付密码错误。页面会提示具体原因。', 'Common causes: a wrong or non 7-digit UID; the recipient can\'t receive IP (not in your team); amount not a multiple of 10; low IP balance; wrong PIN. The page tells you which.'], links: [GO.transfer] },
  { id: 'withdraw', q: ['怎么提现？', 'How do I withdraw?'], keys: ['提现', '提币', '取出', '提款', '出金', '取钱', '提u', 'withdraw', 'cash out', 'take out'],
    a: [`「我的 → 提现」填你的 BSC 地址和数量，最低 ${WD_MIN} USDT，输入支付密码确认。暂不收手续费。只能提 USDT，蟠桃不能提现。`, `In Me → Withdraw enter your BSC address and amount (min ${WD_MIN} USDT) and confirm with your PIN. No fee for now. Only USDT can be withdrawn, not IP.`], links: [GO.withdraw] },
  { id: 'peach-withdraw', q: ['蟠桃能提现吗？', 'Can I withdraw IP?'], keys: ['蟠桃提现', '蟠桃换回', '换回', '换成usdt', '换回usdt', '换u', '蟠桃换usdt', '卖蟠桃', 'withdraw ip', 'sell ip', 'convert ip'],
    a: ['蟠桃不能直接提现，也不能换回 USDT。它用于召唤、修炼、悟空分身、团队内转账和抵扣 Gas 费。', 'IP can\'t be withdrawn or converted back to USDT. It\'s used for summons, training, the Wukong Double, team transfers and Gas fees.'] },
  { id: 'held', q: ['「暂扣」是什么意思？', 'What does "held" mean?'], keys: ['暂扣', '冻结', '锁定', '扣着', 'held', 'frozen', 'locked'],
    a: ['参与召唤时先扣下的召唤蟠桃。已确认但没匹配上全额退回；没确认的失效；匹配成功的在悟空进洞府时正式扣除。资产卡底部能看到暂扣总额。', 'Summon IP set aside when you join. Refunded if you confirmed but weren\'t matched, expired if you didn\'t confirm, and charged when the Wukong enters your cave. See the total at the bottom of the asset card.'], links: [GO.ledger] },
  { id: 'ledger', q: ['在哪看资产明细？', 'Where is my asset history?'], keys: ['明细', '记录', '流水', '账单', '扣了什么', '钱去哪', 'history', 'records', 'statement', 'ledger'],
    a: ['「我的 → 资产明细」：充值、购买、转账、召唤、修炼、罚款、奖励、Gas 费、服务费等每一笔都有记录。交易和召唤分别在「交易记录」「召唤记录」。', 'Me → Asset history lists every deposit, purchase, transfer, summon, training, fee and reward. Trades and summons have their own records.'], links: [GO.ledger, GO.trades, GO.summons] },
  { id: 'uid', q: ['我的 UID 在哪？', 'Where is my UID?'], keys: ['uid', '我的id', '用户编号', '编号', '我的编号', 'user id', 'my id'],
    a: ['「我的」页头像旁边就是你的 UID（7 位数字），点旁边的按钮可复制；「设置」里也有。转账时对方要填你的 UID。', 'Your 7-digit UID is next to your avatar on Me (tap to copy) and in Settings. Others use it to transfer to you.'], links: [GO.security] },
  { id: 'address', q: ['我的钱包地址在哪看？', 'Where is my wallet address?'], keys: ['钱包地址', '我的地址', '地址在哪', 'wallet address', 'my address'],
    a: ['在「我的 → 设置」里，可以复制完整地址。注意：充值要用页面上的「专属充值地址」，不是你自己的钱包地址。', 'In Me → Settings, where you can copy it. Note: deposits go to the personal deposit address shown on the Deposit page, not your own wallet address.'], links: [GO.security] },
  { id: 'switch-wallet', q: ['换了钱包资产还在吗？', 'If I switch wallets, are my assets still there?'], keys: ['换钱包', '换了钱包', '换地址', '另一个钱包', '资产不见', '资产没了', 'switch wallet', 'another wallet', 'assets gone'],
    a: ['钱包地址就是你的账户。换一个地址等于换了一个账户，原来的资产还在原来的地址下，切回原钱包就能看到。', 'Your wallet address is your account. A different address is a different account; your assets stay with the original address — switch back to see them.'] },

  // ───────── 团队与奖励 ─────────
  { id: 'invite', q: ['怎么邀请别人？', 'How do I invite someone?'], keys: ['邀请', '邀请码', '邀请链接', '推荐', '拉人', '分享', 'invite', 'referral', 'invite code', 'share link'],
    a: ['「我的 → 我的团队」里复制邀请链接或邀请码发给对方，对方通过它进来就成为你的同行者。', 'In Me → My team copy your invite link or code and send it; whoever joins through it becomes your companion.'], links: [GO.team] },
  { id: 'peer', q: ['同行奖励是什么？', 'What are companion rewards?'], keys: ['同行奖励', '直推', '一代', '二代', '推荐奖励', '同行者', 'companion reward', 'direct', 'referral reward'],
    a: [`你直接邀请的人是一代同行者，他们邀请的是二代。他们的悟空传承后，你拿修炼利润的一代 ${COMPANION_REWARD.generation1}%、二代 ${COMPANION_REWARD.generation2}%，发 USDT，不从对方利润里扣。前提是你和对方都是有效用户。`, `People you invite are 1st-generation companions; theirs are 2nd. When their Wukongs are passed on you get ${COMPANION_REWARD.generation1}% (1st) or ${COMPANION_REWARD.generation2}% (2nd) of the profit in USDT, not taken from them. Both of you must be active users.`], links: [GO.rewards] },
  { id: 'tribe', q: ['部族奖励和等级怎么算？', 'How do tribe levels and rewards work?'], keys: ['部族', '部族奖励', '团队奖励', '等级', '升级', '几阶', '一阶', '二阶', '三阶', 'tribe', 'tribe level', 'team reward', 'rank up'],
    a: [`有效一代同行者人数和部族有效成员人数要同时达标：一阶 ${T1.direct} 人 + ${T1.members} 人，奖励 ${T1.rate}%；二阶 ${T2.direct} 人 + ${T2.members} 人，${T2.rate}%；三阶 ${T3.direct} 人 + ${T3.members} 人，${T3.rate}%。按级差发放：线上已有人入阶时，你只拿超出的部分。`, `Both counts must be met — active 1st-gen companions and active tribe members: Level I ${T1.direct} + ${T1.members}, ${T1.rate}%; Level II ${T2.direct} + ${T2.members}, ${T2.rate}%; Level III ${T3.direct} + ${T3.members}, ${T3.rate}%. Paid by difference: if someone above in the line already has a level, you get only the extra part.`], links: [GO.tribe] },
  { id: 'diff', q: ['部族奖励为什么比比例少？', 'Why is my tribe reward lower than my rate?'], keys: ['级差', '比例少', '少了', '拿得少', '为什么少', 'difference', 'lower than', 'less than rate'],
    a: [`同一条线上，你和这位成员之间如果已经有人入阶，他先拿他那一阶的比例，你只拿超出的部分。比如你是三阶 ${T3.rate}%，线上有一位二阶 ${T2.rate}%，这一单你拿 ${T3.rate - T2.rate}%。线上有人与你同阶或更高时，这一单没有部族奖励。`, `If someone between you and the member already has a level, they take their rate first and you get only the excess. E.g. you are Level III (${T3.rate}%) and someone above has Level II (${T2.rate}%): you get ${T3.rate - T2.rate}%. If they're at your level or higher, no tribe reward for that one.`], links: [GO.tribe] },
  { id: 'valid', q: ['什么是有效用户？', 'What is an active user?'], keys: ['有效用户', '有效', '未达标', '不达标', '达标', 'active user', 'qualified', 'inactive'],
    a: ['每天 18:00 结算，周期为前一天 18:00 至当天 18:00。本周期内召唤过一次悟空（成功或失败都算），或洞府里持有至少 1 只悟空（修炼中、等待传承都算），就是有效用户。自己不是有效用户时，同行和部族奖励无法获得、也不补发；去召唤一次即可恢复。', 'Settled daily at 18:00 (from 18:00 yesterday to 18:00 today). You are active if you summoned once this period (success or not) or hold at least one Wukong. If you are not active, companion and tribe rewards are not paid and not made up later — summon once to restore it.'], links: [GO.world] },
  { id: 'no-reward', q: ['为什么看不到奖励？', 'Why don\'t I see rewards?'], keys: ['没奖励', '看不到奖励', '奖励没到', '奖励呢', '没收到奖励', 'no reward', 'rewards missing', "didn't get reward"],
    a: ['奖励在成员实际完成传承、产生修炼利润后才有，每天 18:00 结算。你和产生奖励的成员都必须是有效用户；部族奖励还要等级达标并扣除线上已发的比例。奖励全部发 USDT，可在「奖励明细」查看。', 'Rewards come only after a member\'s Wukong is passed on with profit, settled daily at 18:00. You and that member must both be active; tribe rewards also need your level and are paid by difference. All rewards are in USDT — see Rewards.'], links: [GO.rewards] },
  { id: 'reward-when', q: ['奖励什么时候发？', 'When are rewards paid?'], keys: ['什么时候发', '几点发', '结算时间', '18点', '18:00', 'when paid', 'settle time', 'payout time'],
    a: ['每天北京时间 18:00 结算一次，发 USDT 到你的余额，资产明细和奖励明细都有记录。', 'Settled daily at 18:00 (UTC+8) and paid in USDT to your balance, recorded in Asset history and Rewards.'], links: [GO.rewards] },

  // ───────── 其他功能 ─────────
  { id: 'ranking', q: ['排行榜怎么算？', 'How does the ranking work?'], keys: ['排行', '排行榜', '排名', '周榜', '日榜', '榜单', 'ranking', 'leaderboard', 'rank'],
    a: ['现在开的是周榜「每周盈利排名赛」，统计周一 00:00 到周日 24:00（北京时间）完成传承的盈利，前 100 名发蟠桃奖励；日榜暂未开启。', 'The weekly profit ranking is open: Wukongs passed on from Monday 00:00 to Sunday 24:00 (UTC+8) count, and the top 100 get IP rewards. The daily ranking isn\'t open yet.'], links: [GO.ranking] },
  { id: 'notify', q: ['会有提醒吗？', 'Will I get reminders?'], keys: ['提醒', '通知', '消息', '铃铛', 'reminder', 'notification', 'alert'],
    a: ['会。召唤开启前 10 分钟、1 分钟和开启时、结果公布、待打款、待收款、违约、奖励到账等都会推送通知；首页「今日待办」也会列出要做的事。', 'Yes: before and at each summon opening, results, payments due, receipts, defaults and rewards all send notifications, and Home → Today\'s tasks lists what to do.'] },
  { id: 'language', q: ['怎么切换语言？', 'How do I change the language?'], keys: ['语言', '英文', '中文', '切换语言', 'english', 'chinese', 'language', 'switch language'],
    a: ['首页左上角的地球图标，或「我的 → 设置」，可以在中文和英文之间切换。', 'Use the globe icon at the top-left of Home, or Me → Settings, to switch between Chinese and English.'], links: [GO.security] },
  { id: 'rename', q: ['怎么改昵称和头像？', 'How do I change my name or avatar?'], keys: ['昵称', '改名', '名字', '头像', '改头像', 'nickname', 'rename', 'avatar', 'name'],
    a: ['在「我的」页点头像旁的名字即可修改昵称；头像在设置里更换。', 'On Me tap your name next to the avatar to rename; change the avatar in Settings.'], links: [GO.security] },
  { id: 'records-summon', q: ['在哪看召唤记录？', 'Where are my summon records?'], keys: ['召唤记录', '参与记录', '历史召唤', 'summon records', 'summon history'],
    a: ['「我的 → 召唤记录」，能看到每一轮的结果：成功、已返还、未确认召唤（蟠桃已失效）、违约等。', 'Me → Summon records shows each round: matched, returned, not confirmed (IP expired), defaulted, etc.'], links: [GO.summons] },
  { id: 'contact', q: ['怎么联系人工客服？', 'How do I reach live support?'], keys: ['人工', '真人', '客服', '找客服', '联系客服', '投诉', 'human', 'agent', 'live support', 'customer service', 'complain'],
    a: ['点下面的「联系人工客服」，会随机为你分配一位在线客服，在 DeBox 上联系。右上角的「转人工」也可以。', 'Tap Contact live support below to be assigned an online agent at random on DeBox. The Live support button at the top works too.'], links: [GO.human] },
  { id: 'scam', q: ['有人私信说是客服，可信吗？', 'Someone DM\'d me claiming to be support.'], keys: ['私信', '骗子', '诈骗', '假客服', '被骗', '可信吗', '安全吗', 'scam', 'fraud', 'fake support', 'dm', 'safe'],
    a: ['不要信。客服不会主动私信你，不会索要私钥、助记词或支付密码，也不会让你向个人转账。官方客服只有下面的客服 1～9 号，回复前先对照头像。', 'Don\'t trust it. Support never messages you first, never asks for your private key, seed phrase or PIN, and never asks you to send funds to a person. The only official agents are Support #1–#9 below; compare the avatar before you reply.'] },
  { id: 'verify', q: ['怎么确认客服是不是官方的？', 'How do I check an agent is official?'], keys: ['官方客服', '真假', '是不是客服', '是不是官方', '核对', '客服有哪些', '哪些客服', '客服名单', '真客服', 'official', 'real support', 'verify', 'which agents'],
    a: ['官方客服只有下面这 9 位：客服 1～9 号，都在 DeBox 上。点头像可以看他的 DeBox 名片和二维码，对照头像和名字核对。不在名单里的都不是官方客服。', 'The only official agents are the 9 below: Support #1–#9, all on DeBox. Tap an avatar to see their DeBox card and QR code and compare. Anyone not on this list is not official support.'] },
  { id: 'announce', q: ['在哪看公告？', 'Where are the announcements?'], keys: ['公告', '通知公告', '最新消息', '新闻', 'announcement', 'news', 'update'],
    a: ['首页「今日待办」上方的公告条会滚动显示最新公告，点进去是公告中心。', 'The announcement bar above Home → Today\'s tasks scrolls the latest one; tap it for the Announcements page.'], links: [GO.notice] },
]

/** 特殊意图：打招呼、致谢、防骗、收益承诺。这些先于题库匹配 */
export const INTENTS = {
  greet: { keys: ['你好', '您好', '在吗', '嗨', '哈喽', 'hello', 'hi', 'hey', '早上好', '晚上好'], a: ['你好呀！我是 AI 悟空小助手，召唤、打款、修炼、充值、转账、团队奖励……AI 悟空里的事都可以问我。', 'Hi! I\'m the AI Wukong Assistant. Ask me anything about AI Wukong — summoning, payments, training, deposits, transfers, team rewards…'] as Pair },
  thanks: { keys: ['谢谢', '多谢', '感谢', '好的', '明白了', '知道了', 'thanks', 'thank you', 'got it', 'ok'], a: ['不客气！还有别的问题随时问我～', 'You\'re welcome! Ask me anything else anytime.'] as Pair },
  secret: { keys: ['助记词', '私钥', '钱包密码', 'seed phrase', 'mnemonic', 'private key', 'recovery phrase'], a: ['⚠️ 助记词、私钥和钱包密码只属于你自己，任何人（包括客服和我）都不会向你索要，平台也从不需要。谁要谁就是骗子，请不要发给任何人。', '⚠️ Your seed phrase, private key and wallet password are yours alone. No one — not support, not me — will ever ask for them, and the platform never needs them. Anyone asking is a scammer.'] as Pair },
  profit: { keys: ['赚多少', '能赚', '收益率', '回报', '稳赚', '保本', '回本', '会亏', '亏本', '值得投', '投资', '靠谱吗', '能挣', 'profit', 'return', 'roi', 'guarantee', 'invest', 'worth it', 'lose money'], a: ['我只能讲规则，不能承诺任何收益，也不提供投资建议。各阶段的修炼加成、费用和违约规则在百科里写得很清楚，请根据自己的情况谨慎决定。', 'I can only explain the rules — I can\'t promise returns or give investment advice. Growth rates, fees and default rules are in the Encyclopedia; please decide carefully for yourself.'] as Pair },
}

/** 第一次进来时的推荐问题 */
export const STARTERS: Pair[] = [
  ['怎么参与召唤？', 'How do I join a summon?'],
  ['没点确认召唤会怎样？', 'What if I miss Confirm summon?'],
  ['逾期没打款会怎样？', 'What if I pay late?'],
  ['怎么充值？', 'How do I deposit?'],
  ['什么是悟空分身？', 'What is the Wukong Double?'],
  ['什么是有效用户？', 'What is an active user?'],
]
