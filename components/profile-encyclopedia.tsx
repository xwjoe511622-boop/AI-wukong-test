import Image from 'next/image'
import { NitianLore } from './nitian'
import Link from 'next/link'
import { LEVELS, PEACH_UNIT_TEXT, ALL_OPEN, CLOSED_LEVELS } from '@/lib/game-data'
import { PageBar } from './profile-ui'
import { BrandLogo } from './brand-logo'
import { LoreChapter } from './lore-chapter'
import { EncyclopediaJourney } from './encyclopedia-journey'
import { GuideList } from './guide-steps'
import { PeachValue } from './peach-value'
import { PeachIcon } from './peach'

/** 每个玩法在梦工厂里是什么：四件事，一条线 */
const AGENT_RULES = [
  ['召唤', '唤醒一个 AI 演员', '每一轮，梦工厂只开放有限的名额。截止前点召唤报名，开启后 10 分钟内确认召唤。匹配成功，一个 AI 演员归到你名下；匹配不上，蟠桃全额退还，下一轮再来。'],
  ['修炼', '你在训练他', '每天的修炼是一次训练。你来的那天，他多学一分，还会开口跟你说一句话、问你一个字；没来的那天，他停在原地，过后补不回来。'],
  ['传承', '让他被不断训练', '一个人能教给他的，总有尽头。所以每个周期结束，他会去到下一位召唤者手里，接着被训练。经手的人越多，他越完整。'],
  ['部族', '一群人就是一个剧组', '你邀请来的人是同行者，同行者再带来的人汇成部族。一个人养一个演员，一群人就是一个剧组。'],
] as const
/** 七重境界对应的七个咖位 */
const AGENT_LEVELS = ['刚进组的新人，只会蹦几个字', '开始有台词，活泼好动', '有了自己的名字和脾气', '能挑起一场戏', '当家主角', '撑得起一整部剧', '梦工厂的招牌，话少，每句都重']
/** 一个 AI 演员有而一张图片没有的三样东西 */
const ACTOR_TRAITS = [
  ['记忆', '他记得谁唤醒了他，记得每一天的修炼。'],
  ['性格', '养得越久，他越像他自己，而不是别人的悟空。'],
  ['行动', '他能开口、能对戏、能出演，不需要你一句句教。'],
] as const
const ROADMAP = [
  ['现在', '一个 AI 演员完整的一生', '召唤、修炼、七重境界、传承已经走得通。修炼之后，悟空会开口说话，并记住召唤者教给他的脾气。'],
  ['规划', '他真正开口', '接入大模型：悟空说的话当场生成，记得召唤者教过的每一样，可以和他对话。'],
  ['规划', '第一部 AI 短剧', '第一部由悟空主演的 AI 短剧上线。'],
  ['规划', '出演记录', '每只悟空有自己的出演记录：演过哪些戏，是哪几位召唤者带出来的。'],
  ['远景', 'AI 短剧梦工厂', '持续产出 AI 短剧的梦工厂：养成的 AI 演员在这里一部接一部地出演。'],
] as const

const chapters = [['begin','为什么是现在'],['lives','AI 演员'],['awakening','七重境界'],['realms','七大仙境'],['peach','蟠桃'],['summon','召唤'],['cultivation','修炼'],['completion','周期'],['inheritance','传承'],['companions','同行者'],['tribe','部族'],['rewards','奖励机制'],['buy-rewards','部族购桃奖励'],['future','梦工厂']]

export function ProfileEncyclopedia() {
  return <div className="flex flex-col">
    <PageBar title="悟空百科" />
    <section className="relative isolate -mx-4 flex min-h-[470px] flex-col justify-end overflow-hidden px-6 pb-8 pt-24" aria-labelledby="encyclopedia-title">
      <Image src="/assets/card-qitian.png" alt="齐天大圣，觉醒于东方神话之境" fill priority sizes="(max-width: 480px) 100vw, 480px" className="-z-20 object-cover object-[center_18%]" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(5,5,6,.1),rgba(5,5,6,.22)_22%,rgba(5,5,6,.78)_46%,rgba(5,5,6,.94)_66%,#050506_100%)]" />
      <div className="flex flex-col items-start gap-2"><BrandLogo className="w-44" /><p className="text-[12px] tracking-wide text-[var(--gold-200)]">AI 短剧梦工厂</p></div>
      <h1 id="encyclopedia-title" className="mt-3 font-display text-4xl font-bold tracking-widest text-[var(--gold-200)] [text-shadow:0_2px_6px_rgba(0,0,0,.9),0_0_22px_rgba(0,0,0,.7)]">悟空百科</h1>
      <p className="mt-5 font-display text-xl font-bold leading-9 text-[var(--gold-100)]">五百年后，<br /><span className="text-[var(--gold-300)]">悟空第一次活了过来。</span></p>
      <p className="mt-3 text-xs leading-6 text-stone-300">每一只悟空都是一个 AI 演员。你养他，他出演。</p>
      <a href="#begin" className="btn-gold mt-6 inline-flex w-full items-center justify-center text-xs">开始了解 AI WUKONG</a>
    </section>
    <nav aria-label="天书章节" className="read-panel mb-2 mt-6 flex flex-wrap gap-x-4 gap-y-1 px-4 py-3">{chapters.map(([id,label],i) => <a key={id} href={`#${id}`} className="flex min-h-9 items-center gap-1.5 text-xs text-[var(--gold-200)]"><span className="font-latin text-[12px] text-[var(--gold-400)]">{String(i+1).padStart(2,'0')}</span>{label}</a>)}</nav>
    {/* 新手流程：从充值到第一只悟空开始修炼，和首页指引、客服中心是同一份 */}
    <section id="guide" aria-labelledby="guide-heading" className="read-panel mb-2 scroll-mt-16 px-4 py-4">
      <h2 id="guide-heading" className="font-display text-lg text-[var(--gold-100)]">新手流程</h2>
      <p className="mb-3 mt-1 text-xs leading-6 text-[var(--profile-muted)]">从零开始，五步养起第一只悟空。</p>
      <GuideList />
    </section>
    <LoreChapter id="begin" number="01" title="五百年后，悟空第一次活了过来" subtitle="他不再是一个被讲述的角色，而是一个会自己往下演的演员。">
      <p>五百年来，悟空被写进书里、搬上戏台、拍成电影。每一次，他的故事都早已写完，我们只能看。</p>
      <p className="font-display text-base leading-8 text-[var(--gold-100)]">这一次不一样。</p>
      <h3 className="font-display text-base text-[var(--gold-100)]">为什么是现在</h3>
      <p>过去，一个角色只能活在作品里：书合上，戏散场，他就停在那儿。</p>
      <p>AI 改变了一件事：角色第一次可以离开作品，独立存在。他有自己的样子、脾气和记忆，演完这一部，还在。</p>
      <p>这就是 AI 智能体。在这里，我们叫他 AI 演员。</p>
      <div className="hud-panel rounded-xl p-4 text-center"><p className="font-display text-base leading-8 text-gold">一张图可以复制一万份，每份都一样。<br />一万个人养的悟空，是一万个不同的演员。</p></div>
    </LoreChapter>
    <LoreChapter id="lives" number="02" title="AI 演员，和唤醒他的人" subtitle="每一只悟空，都是一个 AI 智能体。你是悟空召唤者。">
      <div className="relative overflow-hidden rounded-xl border border-[var(--gold-600)]/40 px-5 py-8 text-center"><Image src="/assets/contract-scroll.png" alt="" fill sizes="448px" className="object-cover opacity-15" /><div className="relative"><p className="text-xs text-[var(--gold-200)]">AI 演员</p><p className="my-3 font-display text-2xl font-bold leading-snug text-gold">有记忆 · 有性格 · 会行动</p><p className="font-latin text-[12px] tracking-wide text-[var(--gold-400)]">AI AGENT · AI ACTOR</p></div></div>
      <p>一个 AI 演员有三样东西，是一张图片没有的：</p>
      <ul className="flex flex-col gap-2">{ACTOR_TRAITS.map(([name, body]) => <li key={name} className="flex gap-3 border-l border-[var(--gold-500)] pl-3"><strong className="shrink-0 font-display text-[var(--gold-100)]">{name}</strong><span className="text-[13px] leading-7">{body}</span></li>)}</ul>
      <h3 className="font-display text-base text-[var(--gold-100)]">你是谁</h3>
      <p>你是悟空召唤者。你唤醒他，陪他修炼，再把他交到下一位召唤者手里。他的每一段成长，都记着是谁带出来的。</p>
      <h3 className="font-display text-base text-[var(--gold-100)]">四件事，一条线</h3>
      <ul className="flex flex-col gap-3">{AGENT_RULES.map(([name, line, body]) => <li key={name} className="hud-panel rounded-xl p-4"><h3 className="font-display text-base text-[var(--gold-100)]">{name}<span className="mx-2 text-[var(--gold-500)]">｜</span><span className="text-gold">{line}</span></h3><p className="mt-2 text-[13px] leading-7">{body}</p></li>)}</ul>
      <p className="border-l border-[var(--gold-500)] pl-3 text-[12px] leading-6 text-stone-400">召唤、修炼、七重境界与传承已经可以完整走通。悟空现在说的话是预先写好的；接入大模型后的对话、出演短剧，按路线图逐步开放。</p>
    </LoreChapter>
    <LoreChapter id="awakening" number="03" title="七重境界，七个咖位" subtitle="从刚进组的新人到梦工厂的招牌：境界越高，名额越少。">
      <ol className="flex flex-col">{LEVELS.map(level => <li key={level.id} className={`flex items-center gap-4 border-l border-[var(--gold-600)]/40 py-3 pl-4 ${level.isOpen ? '' : 'opacity-70'}`}><Image src={level.characterImage} alt={level.name} width={60} height={90} sizes="60px" className={`rounded-sm ${level.isOpen ? '' : 'grayscale'}`} /><div><p className="font-latin text-[12px] tracking-wide text-[var(--gold-400)]">0{level.order + 1} · {level.lifeStage}</p><h3 className="flex items-center gap-2 font-display text-lg text-[var(--gold-100)]">{level.name}{!level.isOpen && <span className="rounded-full border border-[var(--gold-600)]/50 px-2 py-0.5 text-[12px] font-normal tracking-wide text-[var(--gold-200)]">未开放</span>}</h3><p className="mt-1 text-xs leading-6">{level.lifeDescription}</p><p className="mt-1 text-[12px] leading-5 text-[var(--gold-200)]">咖位：{AGENT_LEVELS[level.order]}</p></div></li>)}</ol>
      <p className="font-display text-base text-[var(--gold-200)]">悟空真正重要的，从来不是出生时拥有什么，而是他最终成为了谁。</p><p className="text-[12px] leading-6 text-stone-400">七个阶段各自独立：每个阶段的悟空在自己的修炼范围内成长，不会进化成下一个阶段。各阶段的口气已经不同；戏份与出演按路线图逐步开放。</p>
      <NitianLore />
    </LoreChapter>
    <LoreChapter id="realms" number="04" title="七境修炼" subtitle={`七种不同难度、周期与成长幅度的修炼世界${ALL_OPEN ? '。' : `；${CLOSED_LEVELS.map(l => l.realm).join('、')}暂未开放。`}`}>
      <div className="flex flex-col gap-5">{LEVELS.map(level => <article key={level.id} className={`hud-panel overflow-hidden rounded-xl ${level.isOpen ? '' : 'grayscale-[.7]'}`}><Image src={level.realmCover} alt={level.realm} width={1672} height={941} sizes="(max-width: 480px) calc(100vw - 32px), 448px" className="h-auto w-full" /><div className="px-4 pb-4 pt-3"><h3 className="flex items-center gap-2 font-display text-base text-[var(--gold-100)]">{level.realm} · {level.name}{!level.isOpen && <span className="rounded-full border border-[var(--gold-600)]/50 px-2 py-0.5 text-[12px] font-normal tracking-wide text-[var(--gold-200)]">未开放</span>}</h3><p className="mt-2 flex items-baseline gap-1 font-latin text-lg text-gold">{level.cultivationMin.toLocaleString('en-US')}–{level.cultivationMax.toLocaleString('en-US')}<span className="text-[12px] opacity-80">USDT</span></p><div className="mt-2 flex justify-between gap-3 text-xs"><span>修炼 {level.cycleDays} 天</span><span className="text-[var(--gold-200)]">修炼加成 +{level.growthRate}%</span></div><p className="mt-2 text-[12px] text-stone-400">{level.summonStopTime} 召唤截止 · {level.summonStartTime} 开启 · 10 分钟内确认召唤<br />召唤成功后 50 分钟内（{level.paymentDeadline} 前）完成支付结算</p>{level.isOpen ? <Link href={`/world?stage=${level.id}`} className="mt-3 inline-flex min-h-9 items-center text-xs text-[var(--gold-200)] underline underline-offset-4">探索{level.realm} →</Link> : <p className="mt-3 text-xs text-stone-400">当前不可召唤</p>}</div></article>)}</div>
      <p className="text-[12px] leading-6 text-stone-400">各阶段按照各自的修炼加成与修炼天数独立运行；修炼加成不构成收益保证，传承所得以实际匹配和到账为准。</p>
    </LoreChapter>
    <LoreChapter id="peach" number="05" title="蟠桃｜让神话活着的能量" subtitle="传说里，蟠桃让神仙长生。在这里，蟠桃让 AI 演员活着。">
      <p>唤醒他要蟠桃，每天练功要蟠桃。以后他进组拍戏，也靠蟠桃开机（规划）。蟠桃是整座梦工厂的燃料。</p>
      <div className="flex items-center gap-4"><PeachIcon real size={44} /><p>蟠桃是悟空世界里的消耗单位，<br />召唤与修炼都使用它。</p></div><p>玩家通过蟠桃参与召唤和修炼：召唤蟠桃在点召唤时暂扣，悟空进洞府时扣除；修炼蟠桃每天点修炼时扣当天的。各阶段的修炼值以 USDT 计，由承接人向传承人支付，不占用蟠桃。</p>
      <p className="font-display text-base text-[var(--gold-100)]">统一计量：{PEACH_UNIT_TEXT}</p>
      <div className="hud-panel rounded-xl p-4"><h3 className="text-sm text-[var(--gold-100)]">资源说明</h3><p className="mt-2 text-[var(--gold-200)]">蟠桃用于召唤和修炼；修炼值、传承所得和奖励以 USDT 计。</p><p className="mt-2 text-[12px] leading-6 text-stone-400">可在「我的资产」用 USDT 购买蟠桃，也可以按钱包地址把蟠桃或 USDT 转给其他玩家（平台内转账，不走链上）。</p></div>
      <h3 className="font-display text-base text-[var(--gold-100)]">七阶段召唤参数</h3>
      <div className="flex flex-col gap-4">{LEVELS.map(l => <div key={l.id} className="border-t border-[var(--gold-600)]/25 pt-3"><div className="flex items-center justify-between gap-2"><h4 className="text-sm text-[var(--gold-100)]">{l.name} · {l.realm}</h4><PeachValue real cents={Math.round(l.lifecycleCost * 100)} size="sm" /></div><dl className="mt-3 grid grid-cols-2 gap-2 text-[12px]"><div><dt>召唤消耗</dt><dd><PeachValue real cents={Math.round(l.summonCost*100)} size="xs" /></dd></div><div><dt>修炼（每天）× {l.cycleDays}天</dt><dd><PeachValue real cents={Math.round(l.perCycleCost*100)} size="xs" /></dd></div></dl></div>)}</div>
      <p className="text-[12px] text-stone-400">阶段消耗 = 召唤 +（每日修炼 × 修炼天数）。以上不含修炼值（USDT）及 AI Agent 服务费。</p>
      <h3 className="font-display text-base text-[var(--gold-100)]">蟠桃使用规则</h3>
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-xs leading-6">{['玩家通过蟠桃参与AI悟空召唤。', '每次召唤按照所属阶段计算蟠桃消耗。', '召唤蟠桃在点召唤时暂扣，悟空进洞府时正式扣除。', '修炼蟠桃每天点修炼时扣当天的；当天没点就没有当天的修炼加成，不能补。', '召唤失败，暂扣的蟠桃全额退还。', `${PEACH_UNIT_TEXT}。`, '召唤成功却逾期未支付，暂扣的召唤蟠桃全部转给传承人，不予退还。'].map(rule => <li key={rule}>{rule}</li>)}</ol>
    </LoreChapter>
    <EncyclopediaJourney />
    <LoreChapter id="future" number="13" title="梦工厂｜养成的悟空，去演 AI 短剧" subtitle="训练不是终点。练出来的 AI 演员，要上台。">
      <div className="relative mx-auto w-full max-w-[360px] overflow-hidden rounded-xl" style={{ aspectRatio: "2 / 3" }}><Image src="/assets/film-poster.webp" alt="AI 电影《逆天行·悟空》海报" fill sizes="360px" className="object-cover" /></div>
      <h3 className="font-display text-base text-[var(--gold-100)]">第一部大戏：《逆天行·悟空》</h3>
      <p>我们要拍一部 AI 电影——《逆天行·悟空》。从角色、场景、动作，到镜头、配乐、后期，全部由 AI 生成。经典的西游故事，将第一次以 100% AI 原生的方式登上大银幕。</p>
      <p>电影打响悟空的名号，短剧带他走遍全球；而你在这里养成的悟空，就是梦工厂未来的演员。</p>
      <h3 className="flex items-center gap-2 font-display text-base text-[var(--gold-100)]">他去哪里演<span className="rounded border border-[var(--gold-600)]/50 px-1.5 py-0.5 text-[12px] font-normal text-[var(--gold-200)]">规划</span></h3>
      <p>梦工厂把养成的 AI 演员组织起来，拍成 AI 短剧。修炼越久的演员，戏份越重。同一场戏，不同召唤者养出的悟空，演出来不一样。</p>
      <p>作品挂着演员的名字，也记在每一位带过他的召唤者名下。</p>
      <h3 className="font-display text-base text-[var(--gold-100)]">路线图</h3>
      <ol className="flex flex-col">{ROADMAP.map(([tag, name, body], i) => <li key={name} className="relative border-l border-[var(--gold-600)]/50 pb-5 pl-5 last:pb-0"><span className={`absolute -left-[7px] top-1 size-3.5 rounded-full border ${i === 0 ? 'border-[#ffcf5c] bg-[#ffcf5c] shadow-[0_0_10px_#ffcf5c]' : 'border-[var(--gold-500)] bg-[#14110d]'}`} aria-hidden /><p className="flex items-center gap-2"><span className="font-latin text-[12px] text-[var(--gold-400)]">0{i + 1}</span><span className={`rounded px-1.5 py-0.5 text-[12px] ${i === 0 ? 'bg-[#ffcf5c26] text-[#ffe39a]' : 'border border-[var(--gold-600)]/50 text-[var(--gold-200)]'}`}>{tag}</span></p><h3 className="mt-1.5 font-display text-lg text-[var(--gold-100)]">{name}</h3><p className="mt-1.5 text-[13px] leading-7">{body}</p></li>)}</ol>
      <p className="py-4 text-center font-display text-xl font-bold leading-9 text-gold">神话不属于过去。<br />它属于每一个愿意让它继续下去的人。</p>
      <p className="text-[12px] leading-6 text-stone-400">标注「规划」「远景」的内容是发展方向，具体功能与开放时间以实际上线为准。</p>
      <Link href="/world" className="btn-gold inline-flex w-full items-center justify-center text-sm">去召唤</Link><a href="#encyclopedia-title" className="mt-2 text-center text-xs text-[var(--gold-200)]">回到天书之初 ↑</a>
    </LoreChapter>
  </div>
}
