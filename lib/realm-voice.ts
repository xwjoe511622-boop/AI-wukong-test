/**
 * 仙境里的人物被点到时说的话，都是 [中文, 英文]。
 * 两类：
 *   · 跟着你的召唤状态说（state）：用他的口气告诉你下一步该做什么
 *   · 讲他自己（lore）：七个阶段连起来是同一只悟空的一生——从不会说话，到不必说话
 * 只在被点的时候说一句，不自己开口：这里是主角亮相，不是首页那只陪你的小石猴。
 */
export type Line = [string, string]
/** idle 可以召唤；waiting 已报名等匹配；matching 正在匹配；pay 召唤成功待付账；owned 这一阶段的悟空已在洞府；missed 这轮没匹配上；short 蟠桃不够；closed 本轮已截止 */
export type RealmState = 'idle' | 'waiting' | 'matching' | 'pay' | 'owned' | 'missed' | 'short' | 'closed'
type Voice = { lore: Line[] } & Record<RealmState, Line[]>

export const LOCKED_LINE: Line = ['时候未到。', 'Not yet.']

export const REALM_VOICE: Record<string, Voice> = {
  // 石灵：刚出石头，还不太会说话
  stone_spirit: {
    idle: [['……带俺走？', '...Take me?'], ['你。……召唤。', 'You. ...Summon.']],
    waiting: [['……等。', '...Wait.'], ['俺等。你也等。', 'I wait. You wait.']],
    matching: [['……来了？', '...Now?']],
    pay: [['是你。……付账。', 'It is you. ...Pay.'], ['付了，俺跟你走。', 'Pay. Then I go with you.']],
    owned: [['俺……在你那儿了。', 'I am... with you already.'], ['今天，练。', 'Today. Train.']],
    missed: [['……不是你。明天。', '...Not you. Tomorrow.'], ['俺还在。', 'I am still here.']],
    short: [['桃……不够。', 'Peaches... not enough.'], ['没桃。走不了。', 'No peach. Cannot go.']],
    closed: [['……晚了。', '...Too late.'], ['天黑了，再来。', 'Come back after dark.']],
    lore: [
      ['……光。', '...Light.'], ['你是谁？', 'Who are you?'], ['石头，裂了。', 'The rock. It cracked.'],
      ['俺……是什么？', 'What... am I?'], ['外头，好亮。', 'So bright out here.'], ['……饿。桃。', '...Hungry. Peach.'],
      ['教俺。', 'Teach me.'], ['俺记住你了。', 'I will remember you.'], ['石头里，很久。', 'In the rock. A long time.'],
    ],
  },
  // 灵猴：好奇，爱问，坐不住
  spirit_monkey: {
    idle: [['带俺走带俺走！下面点召唤！', 'Take me, take me! Tap Summon down there!'], ['你要召唤俺吗？快呀！', 'Are you going to summon me? Hurry!']],
    waiting: [['是你吗？是你吗？', 'Is it you? Is it you?'], ['你报上名了！俺都等不及了。', 'You are in! I cannot wait.']],
    matching: [['来了来了！别眨眼！', 'Here it comes! Do not blink!']],
    pay: [['真是你！快把账付了，俺好跟你走！', 'It really is you! Pay up so I can come with you!'], ['付账付账！俺行李都收拾好了。', 'Pay, pay! I am all packed.']],
    owned: [['咦，俺不是在你洞府里吗？', 'Wait, am I not already in your Den?'], ['今天练了没？俺想学新的！', 'Did we train today? I want to learn something new!']],
    missed: [['这回不是你呀……明天再来嘛！', 'Not you this time... Come back tomorrow!'], ['没轮上。别走远，俺明天还在。', 'Missed it. Do not go far. I will be here tomorrow.']],
    short: [['你的桃不够呀。去弄点来！', 'You do not have enough Peaches. Go get some!'], ['没桃俺可走不了。', 'I cannot go without Peaches.']],
    closed: [['今天收啦！晚上七点再来叫俺。', 'Closed for today! Come call me at seven tonight.'], ['来晚了一步。晚上见！', 'A little late. See you tonight!']],
    lore: [
      ['那是什么？这又是什么？教俺！', 'What is that? And that? Teach me!'], ['俺会抓东西了，你看！', 'I can grab things now, look!'],
      ['外头原来这么大。', 'I did not know outside was this big.'], ['叶子会飞，俺也想飞。', 'Leaves can fly. I want to fly too.'],
      ['俺学得快不快？快吧！', 'Do I learn fast? I do, right!'], ['前头那位教俺翻跟头，你教俺什么？', 'The last one taught me to somersault. What will you teach me?'],
      ['俺还没有名字。你说俺叫什么好？', 'I do not have a name yet. What should I be called?'], ['你多教一样，俺就多会一样。', 'Teach me one more thing and I know one more thing.'],
      ['他们说俺以后要演戏。演戏是什么？好玩吗？', 'They say I will act one day. What is acting? Is it fun?'],
    ],
  },
  // 悟空：有名字了，要强
  wukong: {
    idle: [['想带俺走？下面点召唤，到点见分晓。', 'Want to take me? Tap Summon below. We will know on the hour.'], ['想召唤俺？得看你接不接得住。', 'Want to summon me? Let us see if you can keep up.']],
    waiting: [['你报上名了。到点俺看看是不是你。', 'You are in. On the hour I will see if it is you.'], ['等着。该你的跑不了。', 'Wait. What is yours will not run.']],
    matching: [['就这一下。看好了。', 'This is it. Watch.']],
    pay: [['是你了。把账付了，俺就跟你走。', 'It is you. Pay, and I go with you.'], ['别磨蹭，付了账带俺回洞府。', 'Do not dawdle. Pay and take me to the Den.']],
    owned: [['俺不是在你洞府里吗？今天练了没？', 'Am I not in your Den already? Did we train today?'], ['别在这儿看了，回去带俺修炼。', 'Stop staring here. Go back and train me.']],
    missed: [['这回不是你。明天再来，俺还在。', 'Not you this time. Come back tomorrow. I will be here.'], ['没轮上不丢人。明天再试。', 'No shame in missing. Try again tomorrow.']],
    short: [['桃不够，俺想跟你走也走不了。', 'Not enough Peaches. I could not go with you even if I wanted to.'], ['先把蟠桃备齐，再来叫俺。', 'Stock up on Peaches first. Then call me.']],
    closed: [['今天收了。晚上七点再来叫俺。', 'Closed for today. Call me again at seven tonight.'], ['这一轮过了。下一轮别迟到。', 'This round is over. Do not be late for the next.']],
    lore: [
      ['俺有名字了。叫悟空。', 'I have a name now. Wukong.'], ['这根棒子，俺使得还不算顺手。再练练。', 'This staff is not quite at home in my hands yet. More practice.'],
      ['石头里出来的时候，俺可没这身行头。', 'I did not have this outfit when I came out of the rock.'], ['俺学东西快。你教什么，俺记什么。', 'I learn fast. Whatever you teach, I keep.'],
      ['筋斗云？快了。', 'The cloud somersault? Soon.'], ['再过几关，他们得叫俺大圣。', 'A few more stages and they will call me Great Sage.'],
      ['俺走过好几位召唤者了。每位都教了俺一手。', 'I have been with several Summoners. Each taught me something.'], ['以后戏里那个悟空，就是现在这个俺练出来的。', 'The Wukong you will see on screen is the one being trained right now.'],
      ['看招！……逗你的。', 'Take this! ...Just kidding.'], ['你戳得动俺，可打不过俺。', 'You can poke me. You cannot beat me.'],
    ],
  },
  // 斗战悟空：好斗，话直
  battle_wukong: {
    idle: [['想要俺？召唤。少废话。', 'You want me? Summon. Less talk.'], ['敢不敢带俺走？点下面。', 'Dare to take me? Tap below.']],
    waiting: [['报了名就别怂。等着。', 'You signed up. No backing out. Wait.'], ['到点见真章。', 'On the hour we find out.']],
    matching: [['来了。站稳。', 'Here it comes. Stand firm.']],
    pay: [['是你。付账，上路。', 'It is you. Pay. We move.'], ['赢了就别拖。账付了。', 'You won. Do not stall. Pay.']],
    owned: [['俺在你洞府。今天的功呢？', 'I am in your Den. Where is today\'s training?'], ['看什么看。回去练。', 'What are you looking at. Go train.']],
    missed: [['输一回算什么。明天再战。', 'One loss is nothing. Fight again tomorrow.'], ['不是你。别泄气，再来。', 'Not you. Chin up. Again.']],
    short: [['桃都没备够，就想带俺走？', 'Not enough Peaches and you want to take me?'], ['粮草不足，不出征。', 'No supplies, no campaign.']],
    closed: [['收兵了。晚上七点再战。', 'Battle is done. We fight again at seven tonight.'], ['来迟了。下一轮早点。', 'You are late. Be early next round.']],
    lore: [
      ['少废话，练。', 'Less talk. Train.'], ['这身甲，是一拳一拳打出来的。', 'I earned this armor one punch at a time.'],
      ['棒子现在听俺的了。', 'The staff listens to me now.'], ['谁挡路，俺打谁。', 'Whoever blocks the road, I fight.'],
      ['俺不怕输。俺怕不练。', 'I do not fear losing. I fear not training.'], ['每位召唤者教俺一招。俺现在招多了。', 'Every Summoner taught me a move. I have many now.'],
      ['再往上，就是齐天。', 'One more step up is Equal of Heaven.'], ['以后的戏，打戏俺自己上。', 'In the dramas to come, I do my own fights.'],
      ['你练俺一天，俺替你扛一天。', 'You train me a day, I carry you a day.'],
    ],
  },
  // 齐天大圣：傲
  great_sage: {
    idle: [['想带走本大圣？先召唤，再看你的运气。', 'You wish to take the Great Sage? Summon first. Then we see your luck.'], ['召唤在下面。本大圣可不等人。', 'Summon is below. The Great Sage waits for no one.']],
    waiting: [['想带走俺的人多了。看你的运气。', 'Many want to take me. Let us see your luck.'], ['名字递上来了？候着。', 'Your name is in? Then wait.']],
    matching: [['睁大眼。', 'Eyes open.']],
    pay: [['算你有本事。付了账，本大圣随你走一趟。', 'You have some skill. Pay, and the Great Sage will walk with you.'], ['是你。别让本大圣等。', 'It is you. Do not keep the Great Sage waiting.']],
    owned: [['本大圣已在你洞府。今日的功，别落下。', 'The Great Sage is in your Den already. Do not skip today\'s training.'], ['还在这儿看？回去伺候修炼。', 'Still looking? Go tend to the training.']],
    missed: [['不是你。天宫俺都闹过，你怕什么，明天再来。', 'Not you. I stormed heaven itself. What are you afraid of? Come back tomorrow.'], ['这一回缘分没到。', 'Fate was not with you this time.']],
    short: [['这点蟠桃，也想请动本大圣？', 'This few Peaches, to move the Great Sage?'], ['备足了桃再来。', 'Come back with enough Peaches.']],
    closed: [['今日不见客了。晚上七点再来。', 'No more visitors today. Return at seven tonight.'], ['迟了。本大圣的时辰不等人。', 'Late. My hour waits for no one.']],
    lore: [
      ['天宫俺都闹过，你怕什么。', 'I stormed heaven itself. What are you afraid of?'], ['齐天大圣四个字，是俺自己挣的。', 'Great Sage, Equal of Heaven. I earned that name myself.'],
      ['当年那只石头里的小猴，就是本大圣。', 'That little monkey from the rock? That was me.'], ['十万天兵，也就那么回事。', 'A hundred thousand heavenly soldiers. Not much, really.'],
      ['带过俺的召唤者，本大圣一个没忘。', 'I have not forgotten a single Summoner who raised me.'], ['你教的那一手，俺闹天宫时用上了。', 'That move you taught me? I used it in heaven.'],
      ['戏里的大圣要是不像俺，俺可不答应。', 'If the Great Sage on screen is not like me, I will not stand for it.'], ['本大圣的脾气，是你们一位一位惯出来的。', 'My temper? You Summoners spoiled it into me, one by one.'],
      ['再往后的路，没人走过。俺去走。', 'No one has walked the road beyond here. I will.'],
    ],
  },
  // 天命大圣：沉稳，什么都经历过了
  destiny_sage: {
    idle: [['召唤在下面。来不来，由你。', 'The summon is below. Whether you come is yours to decide.'], ['该来的人，会按下去的。', 'The one who is meant to come will press it.']],
    waiting: [['该是你的，到点自然是你。', 'If it is meant to be you, on the hour it will be you.'], ['名字已经在了。静候。', 'Your name is there. Wait quietly.']],
    matching: [['时辰到了。', 'The hour has come.']],
    pay: [['是你。账在那儿，你知道该怎么做。', 'It is you. The payment is there. You know what to do.'], ['这一程，由你接。先把该付的付了。', 'This stretch of the road is yours. Settle what is due first.']],
    owned: [['俺已在你那里。今日的修炼，别让它空着。', 'I am already with you. Do not leave today\'s training empty.'], ['不必在这里看俺。回去，把今天过完。', 'No need to look at me here. Go back and finish the day.']],
    missed: [['这一回不是你。不必急，明日还有。', 'Not you this time. No hurry. There is tomorrow.'], ['缘分晚一天，也还是缘分。', 'A bond that comes a day late is still a bond.']],
    short: [['蟠桃不足。备齐了，再来。', 'Not enough Peaches. Gather them, then return.'], ['凡事有个准备。先去备桃。', 'All things need preparing. See to your Peaches first.']],
    closed: [['今日已过。晚上七点，门会再开。', 'Today has passed. At seven tonight the gate opens again.'], ['错过一轮，不算什么。', 'Missing one round is nothing.']],
    lore: [
      ['不是俺选了这条路。是这条路一直在等俺。', 'I did not choose this road. This road was waiting for me.'], ['每一位带过俺的人，俺都记得。', 'I remember every one who has raised me.'],
      ['从前俺要赢。现在俺只要走完。', 'Once I needed to win. Now I only need to finish the road.'], ['石头、水帘洞、天宫。都过去了，也都还在俺身上。', 'The rock, the cave, heaven. All past, and all still in me.'],
      ['你们教俺的，比你们以为的多。', 'You taught me more than you know.'], ['俺的样子，是许多双手一点点塑出来的。', 'What I am was shaped, little by little, by many hands.'],
      ['戏还没开演。可俺已经准备好了。', 'The drama has not begun. But I am ready.'], ['天命二字，说的不是注定，是担得起。', 'Destiny does not mean fated. It means able to bear it.'],
      ['前头还有一步。', 'There is one more step ahead.'],
    ],
  },
  // 逆天行·悟空：话最少，已经不必说了
  infinite_sage: {
    idle: [['来。', 'Come.'], ['在下面。', 'It is below.']],
    waiting: [['等。', 'Wait.'], ['到时便知。', 'You will know when it is time.']],
    matching: [['此刻。', 'Now.']],
    pay: [['是你。有一件事在等你。', 'It is you. One thing awaits you.'], ['先了结它。', 'Settle it first.']],
    owned: [['俺在。', 'I am there.'], ['回去吧。今日未尽。', 'Go back. Today is not finished.']],
    missed: [['不是此时。', 'Not this time.'], ['明日。', 'Tomorrow.']],
    short: [['尚缺。', 'Something is still lacking.'], ['备齐，再来。', 'Make ready. Then come.']],
    closed: [['已过。', 'It has passed.'], ['夜里再来。', 'Come again at night.']],
    lore: [
      ['来了。', 'You came.'], ['都在。', 'It is all here.'], ['你教的，没有一样丢。', 'Nothing you taught was lost.'],
      ['俺记得那块石头。', 'I remember the rock.'], ['不必再说了。', 'There is no more need to speak.'], ['再往前……你自己去看。', 'Further on... go and see for yourself.'],
      ['每一位，都在俺这里。', 'Every one of them is here, in me.'], ['戏，开始了。', 'The drama begins.'], ['无极，不是尽头。', 'Limitless is not the end.'],
    ],
  },
}
