/**
 * 充值与提现（只支持 BSC 链上的 USDT）。
 *
 * 充值：每个用户有一个「专属充值地址」，由第三方托管钱包生成、和账户一一绑定。
 * 用户复制这个地址，从任何钱包或交易所把 USDT（BEP-20）转进来即可，不需要在 DApp 里连钱包授权。
 * 托管方监测到到账、等足区块确认后通知平台，平台给这个用户的余额入账。
 *
 * 提现：用户填 BSC 收款地址和数量，输支付密码，由托管钱包转出。
 *
 * 现在的状态：托管方接口还没接入。体验版里的专属地址是按钱包地址算出来的演示地址（不能真的收款），
 * 到账用「模拟到账」演示。正式版接入托管接口后，地址由托管方生成，入账以托管方的到账通知为准。
 */
export const DEPOSIT_CHAIN = { name: 'BNB Smart Chain', short: 'BSC', standard: 'BEP-20', explorer: 'https://bscscan.com' }
/** 最低充值：低于这个数不入账（分） */
export const DEPOSIT_MIN_CENTS = 1_000
/** 到账需要的区块确认数（BSC 约 3 秒一个块） */
export const DEPOSIT_CONFIRMATIONS = 15
/** 最低提现（分） */
export const WITHDRAW_MIN_CENTS = 1_000
/** 提现手续费（分）：每笔 2 USDT，从余额里另外扣（提 100 到账 100，余额扣 102） */
export const WITHDRAW_FEE_CENTS = 200
/** 托管方接口是否已接入（接入后改为 true，并由接口返回真实地址） */
export const CUSTODY_LIVE = false

/** BSC 地址格式：0x 加 40 位十六进制 */
export const isBscAddress = (text: string) => /^0x[0-9a-fA-F]{40}$/.test(text.trim())

/** 演示用的专属充值地址：由钱包地址确定地算出来，同一个账户每次看到的都一样。正式版由托管方生成 */
export function depositAddressFor(player: string) {
  if (!player) return ''
  let out = ''
  let h = 0x811c9dc5
  for (let round = 0; out.length < 40; round++) {
    for (const ch of `${player.toLowerCase()}#deposit#${round}`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0
    out += h.toString(16).padStart(8, '0')
  }
  return '0x' + out.slice(0, 40)
}
