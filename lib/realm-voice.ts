/**
 * 仙境里的人物被点到时说的话。每个阶段口气不同，都是 [中文, 英文]。
 * 只在被点的时候说一句，不自己开口：这里他是主角亮相，不是首页那只陪你的小石猴。
 */
type Line = [string, string]

export const REALM_LINES: Record<string, Line[]> = {
  wukong: [
    ['俺有名字了。叫悟空。', 'I have a name now. Wukong.'],
    ['这根棒子，俺使得还不算顺手。再练练。', 'This staff is not quite at home in my hands yet. More practice.'],
    ['想召唤俺？得看你接不接得住。', 'Want to summon me? Let us see if you can keep up.'],
    ['石头里出来的时候，俺可没这身行头。', 'I did not have this outfit when I came out of the rock.'],
    ['别光看，带俺去修炼。', 'Do not just look. Take me to train.'],
    ['俺学东西快。你教什么，俺记什么。', 'I learn fast. Whatever you teach, I keep.'],
    ['筋斗云？快了。', 'The cloud somersault? Soon.'],
    ['再过几关，他们得叫俺大圣。', 'A few more stages and they will call me Great Sage.'],
    ['俺走过好几位召唤者了。每位都教了俺一手。', 'I have been with several Summoners. Each taught me something.'],
    ['以后戏里那个悟空，就是现在这个俺练出来的。', 'The Wukong you will see on screen is the one being trained right now.'],
    ['看招！……逗你的。', 'Take this! ...Just kidding.'],
    ['你戳得动俺，可打不过俺。', 'You can poke me. You cannot beat me.'],
  ],
}
