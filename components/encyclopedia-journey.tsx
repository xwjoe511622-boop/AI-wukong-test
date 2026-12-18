import { TRIBE_TIERS, rewardParts } from '@/lib/profile-rules'
import { AI_CUSTODY_FEE_PCT, LEVELS, LEVEL_BY_ID, COMPANION_REWARD, PAYMENT_WINDOW_HOURS, PAYMENT_MINUTES, GAS_FEE_PCT } from '@/lib/game-data'
import { TierMedalArt } from './tier-medal'
import { VALID_RULE_CYCLE, VALID_RULE_SHORT } from '@/lib/valid-user'
import { settlement } from '@/lib/cultivation-preview'
import { LoreChapter } from './lore-chapter'
import { PeachValue, UsdtValue } from './peach-value'

export function EncyclopediaJourney() {
  const level = LEVEL_BY_ID.great_sage
  const example = { id: 'encyclopedia-example', stage: level.id, principal: level.rangeMin * 100, started: 0, completed: level.cultivationCount }
  const amounts = settlement(example)
  const stacked = rewardParts(10000, 1, 2)
  return <>
    <LoreChapter id="summon" number="06" title="召唤｜唤醒一个 AI 演员" subtitle="截止前点召唤报名，开启后 5 分钟内确认召唤，成功后限时支付结算。">
      <ol className="flex flex-col">{['截止前点召唤 · 暂扣召唤蟠桃','召唤开启 · 5 分钟内点「确认召唤」','5 分钟到 · 公布结果并通知','召唤成功 · 匹配到传承人','承接人 55 分钟内（本轮结束前）完成支付结算','传承人确认实际到账','悟空进入洞府 · 蟠桃正式扣除'].map((text, i) => <li key={text} className="flex min-h-12 items-center gap-4 border-l border-[var(--gold-600)]/40 pl-4"><span className="font-latin text-xs text-[var(--gold-400)]">0{i + 1}</span><span className="text-[var(--gold-100)]">{text}</span></li>)}</ol>
      <p>玩家通过蟠桃参与召唤。点召唤时暂扣召唤蟠桃；召唤失败不产生交易，暂扣的蟠桃全额退还，可继续参与后续召唤。每个召唤周期每人参与一次。修炼值以 USDT 计，蟠桃只用于召唤与修炼。</p>
      <div className="hud-panel rounded-xl p-4"><h3 className="font-display text-base text-[var(--gold-100)]">召唤时间表 · 北京时间</h3><div role="table" aria-label="召唤时间表" className="mt-3 text-xs"><div role="row" className="grid grid-cols-[1.3fr_1.5fr_1fr_1fr] gap-2 border-b border-[var(--gold-600)]/30 pb-2 text-[12px] text-[var(--gold-200)]"><span role="columnheader">阶段</span><span role="columnheader">召唤周期</span><span role="columnheader" className="text-right">开放召唤</span><span role="columnheader" className="text-right">停止召唤</span></div>{LEVELS.map(l => <div role="row" key={l.id} className="grid grid-cols-[1.3fr_1.5fr_1fr_1fr] items-center gap-2 border-b border-[var(--gold-600)]/15 py-2 last:border-0"><span role="cell" className="whitespace-nowrap text-[var(--gold-100)]">{l.name}{l.isOpen ? '' : '（未开放）'}</span><span role="cell" className="whitespace-nowrap font-latin tabular-nums">{l.summonWindow}</span><span role="cell" className="text-right font-latin tabular-nums">{l.summonStartTime}</span><span role="cell" className="text-right font-latin tabular-nums">{l.summonStopTime}</span></div>)}</div><p className="mt-3 text-[12px] leading-6 text-stone-400">停止召唤即截止时间，须在此之前点「召唤」报名；到开放召唤的时刻召唤开启，报名的玩家须在 5 分钟内点「确认召唤」才参与匹配，什么时候点都一样、不分先后，5 分钟到统一公布结果。</p><ul className="mt-2 flex flex-col gap-1"><li>• <strong>未确认召唤</strong>：未在规定时间内完成确认，将视为自动放弃本轮召唤资格，所投入的蟠桃自动失效，不予退还。</li><li>• <strong>确认但未匹配成功</strong>：已完成召唤确认，但最终未能匹配成功，所投入的蟠桃将全额退还。</li></ul></div>
      <div className="hud-panel rounded-xl p-4"><h3 className="font-display text-base text-[var(--gold-100)]">承接人与传承人交易</h3><p className="mt-2">承接人为支付方：收到交易通知后，系统自动启动 {PAYMENT_MINUTES} 分钟支付倒计时，须在规定时间内向指定传承人完成支付结算，支付结算从 USDT 余额扣除。传承人为收款方：核实实际到账金额后确认收款，不得无故拖延或拒绝。交易有争议时请联系客服，以系统记录为准。</p></div>
      <div className="hud-panel rounded-xl p-4"><h3 className="font-display text-base text-[var(--gold-100)]">召唤履约与违约处罚</h3>
        <p className="mt-2">召唤成功即进入履约阶段：须在本轮召唤周期结束前（例如石灵 11:05 出结果、12:00 前）完成打款，向匹配对方履行支付义务。请确保账户资金充足。</p>
        <ul className="mt-2 flex flex-col gap-1"><li>· 每次违约：暂扣的召唤蟠桃转给对方作为违约补偿</li><li>· 第 2 次违约起：暂停召唤</li></ul>
        <p className="mt-2">暂停期间不能召唤、也不能修炼（含召唤悟空分身），悟空会等你，暂停期间延期的天数不收延期罚款；收款、打款不受影响。停用期间只要完成一次打款履约，即自动解除停用，违约次数清零；之后再违约从第 1 次重新算。停用期满自动恢复召唤，违约次数保留。</p></div>
      <div className="hud-panel rounded-xl p-4"><h3 className="font-display text-base text-[var(--gold-100)]">蟠桃用途</h3>
        <p className="mt-2">蟠桃是 AI 悟空生态内的功能道具，1 USDT = 1 蟠桃，主要有四种用途：</p>
        <ol className="mt-2 flex flex-col gap-1"><li>1｜召唤悟空：参与召唤时暂扣召唤蟠桃。</li><li>2｜悟空修炼：每日修炼消耗蟠桃，推进修炼进程。</li><li>3｜盈利分润：悟空传承有盈利的，按盈利的 {GAS_FEE_PCT}% 收取蟠桃作为生态服务费，实际收到 USDT 后才结算。</li><li>4｜悟空分身 · AI Agent：自愿开启，由你的专属 AI Agent 代为每日修炼，按盈利的 {AI_CUSTODY_FEE_PCT}% 收取蟠桃作为 AI Agent 服务费；不开启不影响其他功能。</li></ol>
        <p className="mt-2">各项蟠桃使用及结算，按照平台公布的规则执行。</p></div>
      <p className="text-[12px] leading-6 text-stone-400">召唤成功后，可在首页待办或「我的 → 我的交易」中查看匹配的传承人并完成支付结算；传承人确认到账后悟空进入洞府。支付结算从你的 USDT 余额扣除。</p>
    </LoreChapter>
    <LoreChapter id="cultivation" number="07" title="修炼｜你在训练他" subtitle="每天为他修炼一次；没有人来的那一天，他就停在原地。">
      <div className="flex flex-wrap gap-2">{Object.values(LEVEL_BY_ID).map(l => <span key={l.id} className="rounded-full border border-[var(--gold-600)]/40 px-3 py-1 text-xs text-[var(--gold-200)]">{l.name} · {l.cycleDays}天</span>)}</div>
      <p>七阶段修炼天数各不相同：{LEVELS.map(l => `${l.name} ${l.cycleDays} 天`).join('、')}。</p>
      <p>悟空进洞府后，需要每天进修炼室点一次「修炼」：点了扣当天的修炼蟠桃、算当天的修炼加成。当天没点，悟空就停在原来的进度等你，收益不扣，只是晚一天完成；修满规定的天数才算修炼完成。完成后延期几天，就要缴几天的修炼蟠桃作为延期罚款，缴清才进入传承匹配。</p><p>不想每天来，可以用「悟空分身」：悟空化出由 AI 驱动的分身（你的专属 AI Agent），替你修完余下的天数；不管之前自己修了几天，只要还有没修的天数，随时都能召唤。余下天数的修炼蟠桃在召唤悟空分身时一次扣完；传承结算时，收这只悟空全部修炼增长的 {AI_CUSTODY_FEE_PCT}% 作为 AI Agent 服务费，不管之前自己修了几天。分身从今天起替你连续修满，不会再延期；之前已经延期的天数照样要缴罚款。只修炼一天的石灵没有分身修炼。</p><div className="hud-panel rounded-xl p-4"><h3 className="font-display text-base text-[var(--gold-100)]">{LEVEL_BY_ID.wukong.name} · 修炼蟠桃</h3><p className="mt-2 flex flex-wrap items-center gap-1 text-xs leading-6">每日 <PeachValue real cents={LEVEL_BY_ID.wukong.cultivationCost * 100} size="xs" /> × {LEVEL_BY_ID.wukong.cycleDays} 天，共 <PeachValue real cents={LEVEL_BY_ID.wukong.cultivationCost * LEVEL_BY_ID.wukong.cycleDays * 100} size="xs" />，每天点修炼时扣当天的。</p></div>
    </LoreChapter>
    <LoreChapter id="completion" number="08" title="周期｜时间自有答案" subtitle="修炼天数走完，进入传承。">
      <p>从召唤成功那一刻起算，修炼天数走完即进入传承，不能提前，也没有付费加速；修炼增长只按实际点过修炼的天数计算。例如{LEVEL_BY_ID.battle_wukong.name}修炼 {LEVEL_BY_ID.battle_wukong.cycleDays} 天，第 {LEVEL_BY_ID.battle_wukong.cycleDays} 天结束后进入传承。</p><div className="hud-panel rounded-xl p-4 text-center font-display text-base text-gold">每日修炼 → 周期结束 → 传承</div>
    </LoreChapter>
    <LoreChapter id="inheritance" number="09" title="传承｜让他被不断训练" subtitle="传承不是结束，是下一轮训练的开始。">
      <p>一个人能教给他的，总有尽头。所以每个周期结束，他会去到下一位召唤者手里，接着被训练。你接过的不是一个新人，而是带着前面每一位召唤者痕迹的悟空；你交出去的，会成为下一个人的起点。</p>
      <div className="hud-panel rounded-xl p-4 text-center text-[var(--gold-100)]">周期结束 · 进入传承</div><p>修炼天数走完，进入传承中：等下一轮同阶段召唤匹配到承接人，由承接人向你支付；你核实到账并确认收款后，传承完成，传承所得进入 USDT 余额。</p>
      <div className="hud-panel rounded-xl p-4"><h3 className="font-display text-base text-[var(--gold-100)]">齐天大圣 · 传承所得示例</h3><dl className="cultivation-facts mt-4"><div><dt>修炼值</dt><dd><UsdtValue cents={example.principal} size="sm" /></dd></div><div><dt>修炼加成</dt><dd>+{level.growthRate}%</dd></div><div><dt>修炼增长</dt><dd><UsdtValue cents={amounts.profit} sign="+" size="sm" /></dd></div><div className="border-t border-[var(--gold-600)]/30 pt-3"><dt>本次传承所得</dt><dd><UsdtValue cents={amounts.received} size="lg" /></dd></div></dl></div><p>传承所得 = 修炼值 + 修炼增长，以 USDT 计。用过「悟空分身」的悟空，传承时收修炼增长的 {AI_CUSTODY_FEE_PCT}% 作为 AI Agent 服务费。平台对召唤收取 Gas 费：传承有利润的，收利润的 {GAS_FEE_PCT}%，扣蟠桃，蟠桃不够的从到账的 USDT 扣。</p>
    </LoreChapter>
    <LoreChapter id="companions" number="10" title="同行者｜有人同行" subtitle="与君同行，共赴悟空世界。">
      <p>你直接邀请的人（一代同行者）和他们再邀请的人（二代同行者），都是你的同行者。同行奖励算这两代；第三代起没有同行奖励，但计入你的部族。</p><div className="grid grid-cols-2 gap-2">{Object.values(COMPANION_REWARD).map((rate, i) => <div key={i} className="hud-panel rounded-xl px-2 py-4 text-center"><p className="text-xs text-stone-300">{['一代', '二代', '三代'][i]}同行者</p><p className="mt-2 font-latin text-2xl text-gold">{rate}%</p><p className="mt-1 text-[12px] text-stone-400">修炼利润 · 发 USDT</p></div>)}</div><p>奖励基数仅为成员完成传承后实际产生的修炼利润，不是充值、修炼值、召唤消耗或修炼消耗。平台额外发放，不扣成员的收益。奖励直接发 USDT。</p>
      <div className="hud-panel rounded-xl p-4"><h3 className="font-display text-base text-[var(--gold-100)]">有效用户</h3><p className="mt-2">{VALID_RULE_SHORT}{VALID_RULE_CYCLE}部族晋升只统计有效用户；未达标的成员完成传承不产生奖励，自己未达标时不能获得同行与部族奖励。</p></div>
    </LoreChapter>
    <LoreChapter id="tribe" number="11" title="部族｜一群人就是一个剧组" subtitle="部族，是完整同行网络，不包含自己。">
      <p>有效一代同行者人数与部族有效成员人数必须同时达标。</p><ol className="flex flex-col gap-3">{TRIBE_TIERS.map(t => <li key={t.level} className="hud-panel flex items-center justify-between gap-3 rounded-xl p-4"><TierMedalArt level={t.level} size={52} still className="-my-2 -ml-1" /><div className="flex-1"><h3 className="font-display text-base text-[var(--gold-100)]">{t.name}</h3><p className="mt-1 text-xs leading-6">有效一代同行者 ≥ {t.companions}人<br />且部族有效成员 ≥ {t.members}人</p></div><div className="text-right"><p className="font-latin text-2xl text-gold">{t.rate}%</p><p className="text-[12px] text-stone-400">奖励比例 · 发 USDT</p></div></li>)}</ol><p>部族成员实际完成传承产生的修炼利润，按当前部族奖励比例计算并发 USDT；包含所有层级的成员，不按充值或消耗计算。</p><p>部族奖励怎么算：同一条线上，你和这位成员之间如果已经有人入阶，他先拿他那一阶的比例，你只拿自己比例超出的部分；线上有人与你同阶或更高时，这一单没有部族奖励。同行奖励不受影响。</p>
    </LoreChapter>
    <LoreChapter id="rewards" number="12" title="奖励机制｜每份同行，分别记录" subtitle="同行奖励与部族奖励可以叠加，不能混成一条。">
      <p className="flex flex-wrap items-center gap-1">例如二阶部族，一位一代同行者修炼增长 <UsdtValue cents={10000} size="xs" />：</p><div className="hud-panel rounded-xl p-4"><dl className="cultivation-facts">{stacked.map(part => <div key={part.type}><dt>{part.type === 'companion' ? '同行奖励' : '部族奖励'} · {part.rate}%</dt><dd><PeachValue cents={part.amountCents} size="sm" /></dd></div>)}</dl></div><p>同一成员、同一次传承，同行和部族分别记录来源、部族等级、实际修炼增长、比例、金额和时间。奖励发到蟠桃余额，可在「我的资产」查看，不从成员的修炼增长扣除。</p>
    </LoreChapter>
  </>
}
