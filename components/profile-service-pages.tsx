'use client'

import { PayPinSetting } from './pay-pin'
import { CopyIcon } from './copy-icon'
import { ANNOUNCEMENTS } from '@/lib/announcements'
import { uidOf } from '@/lib/wallet'
import { useWallet } from './wallet-gate'
import { LangSwitch } from './lang-provider'
import { TRIAL_MODE } from '@/lib/game-data'
import { useState, type FormEvent } from 'react'
import { BrandLogo } from './brand-logo'
import { SupportCenter } from './support-center'
import { AvatarSetting } from './avatar-setting'
import { useProduct } from './product-provider'
import { useGame } from '@/lib/game-context'
import { ProfileButton, ProfileButtonLink, ProfileEmpty, ProfilePageHeader } from './profile-ui'

export function ProfileServicePage({ section, initialCode = '' }: { section: string; initialCode?: string }) {
  const { playerId } = useGame()
  const { act } = useProduct()
  const wallet = useWallet()
  const [notice, setNotice] = useState('')
  const [code, setCode] = useState(initialCode)
  const [pending, setPending] = useState(false)
  const [joined, setJoined] = useState(false)
  const titles: Record<string,string> = { announcements: '公告中心', support: '客服中心', security: '设置', language: '语言设置', about: '关于 AI WUKONG', join: '接受邀请' }
  async function accept(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending || joined) return
    setPending(true); setNotice('')
    try {
      const accepted = act({ type: 'invite', code })
      if (!accepted) throw new Error('无法接受此邀请，请检查邀请码，且不能邀请自己或重复建立关系。')
      setJoined(true); setNotice('已接受邀请，同行关系已建立。')
    } catch (error) { setNotice((error as Error).message) }
    finally { setPending(false) }
  }
  return <div className="flex flex-col gap-5"><ProfilePageHeader title={titles[section]} />
    {section === 'announcements' && <>{ANNOUNCEMENTS.length ? <ul className="flex flex-col gap-3">{ANNOUNCEMENTS.map(a => <li key={a.id} className="profile-surface profile-article"><p className="flex items-center justify-between gap-2 text-[12px] text-[var(--profile-muted)]"><span className="announce-bar-tag">公告</span><span className="num" data-no-i18n>{a.date.replaceAll('-', '/')}</span></p><h2 className="!mt-2">{a.title}</h2><p>{a.body}</p></li>)}</ul> : <ProfileEmpty title="暂无新公告">世界动态与功能开放信息将在这里公布。</ProfileEmpty>}<div className="profile-article profile-surface"><h2>玩法提示</h2><p>截止前点召唤报名，开启后 5 分钟内点「确认召唤」（未确认的视为自动放弃，蟠桃不予退还）；召唤成功后向传承人完成支付结算，传承人确认到账即进入洞府，之后每天点一次修炼；传承时由承接人向你支付，确认收款后传承完成。待办会显示在首页。</p><ProfileButtonLink href="/me/encyclopedia" size="small">查看悟空百科</ProfileButtonLink></div></>}
    {section === 'support' && <SupportCenter address={playerId} />}
    {section === 'security' && <><AvatarSetting /><PayPinSetting /><section className="profile-surface flex items-center justify-between gap-3"><h2 className="font-display text-base text-[#e5d5b1]">语言 / Language</h2><LangSwitch label /></section><section className="profile-surface profile-article"><h2>悟空世界身份</h2><p>悟空召唤者</p><p className="text-[12px] text-[var(--profile-muted)]">钱包地址{wallet.session?.demo ? '（演示地址，未连接钱包）' : ''}</p><p className="flex items-start gap-1.5"><span className="select-text break-all font-mono text-xs">{playerId}</span><CopyIcon value={playerId} label="钱包地址" className="!mt-[-5px]" /></p>{playerId && <><p className="mt-2 text-[12px] text-[var(--profile-muted)]">UID</p><p className="flex items-center gap-1.5"><span className="font-mono text-xs" data-no-i18n>{uidOf(playerId)}</span><CopyIcon value={uidOf(playerId)} label="UID" /></p></>}<div className="mt-2 flex flex-wrap gap-2"><ProfileButton size="small" secondary onClick={wallet.disconnect}>{wallet.session?.demo ? '退出并连接钱包' : '断开钱包'}</ProfileButton></div></section><section className="profile-surface profile-article"><h2>账户安全</h2><p>钱包地址就是你在悟空世界的身份，客服核实问题时会用到。断开钱包不会清除这个地址下的记录，重新连接同一个地址即可继续。</p><p>付款和提现需要输入 6 位支付密码。支付密码不是钱包密码，平台任何时候都不会索要钱包密码或助记词。</p><p>请勿向任何人透露账户信息和支付密码；所有支付结算都在平台内完成，不要私下向个人转账，也不要向别人的钱包地址直接转账。</p></section></>}
    {section === 'language' && <section className="profile-surface profile-article"><h2>当前语言</h2><p>简体中文 · 已启用</p><p>目前仅支持简体中文，后续语言开放后可在此切换。</p></section>}
    {section === 'about' && <section className="profile-surface profile-article text-center"><BrandLogo className="mx-auto mb-5 w-60" /><h2>AI WUKONG</h2><p>五百年后，悟空第一次活了过来。</p><p>每一只悟空都是一个 AI 演员：有记忆，有性格，会行动。由一位位召唤者接力训练，再去出演 AI 短剧。</p><p>AI 短剧梦工厂</p><div className="mt-5"><ProfileButtonLink href="/me/encyclopedia" size="small">探索悟空百科</ProfileButtonLink></div></section>}
    {section === 'join' && <><section className="profile-surface profile-article"><h2>与君同行，共赴悟空世界</h2><p>输入同行者分享的邀请码，建立同行关系。只能接受一次，不能接受自己的邀请。</p></section>{joined ? <ProfileEmpty title="同行之缘，已然缔结"><ProfileButtonLink href="/me" size="small">返回我的</ProfileButtonLink></ProfileEmpty> : <form onSubmit={accept} className="profile-surface flex flex-col gap-4"><div><label htmlFor="invite-code" className="mb-2 block text-sm text-[var(--gold-200)]">邀请码</label><input id="invite-code" autoComplete="off" spellCheck={false} inputMode="numeric" required maxLength={7} pattern="[1-9][0-9]{6}" value={code} onChange={e => setCode(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault() }} className="w-full rounded-lg border border-[var(--profile-border)] bg-[var(--profile-surface)] px-3 py-3 font-mono text-sm text-[var(--gold-100)]" /><p className="mt-2 text-[12px] text-[var(--profile-muted)]">请输入 7 位数字邀请码。</p></div><ProfileButton type="submit" size="large" disabled={pending || !playerId}>{pending ? '正在建立同行关系…' : '确认接受邀请'}</ProfileButton></form>}</>}
    <p role="status" className="text-xs leading-6 text-[var(--gold-200)]">{notice}</p>
  </div>
}
