/**
 * 支付密码：6 位数字，只用于「提现」和「召唤成功后的付款」。
 *
 * 体验版没有后台：密码只以 PBKDF2 加盐哈希的形式存在这台设备的浏览器里，用来演示完整流程。
 * 正式版必须把校验放到服务器上（同样只存哈希、限制尝试次数），前端只负责输入。
 *
 * 规则：
 * - 第一次设置：输两遍，不用钱包签名（登录时已经用钱包签过名）
 * - 修改：先输旧密码
 * - 忘记重设：钱包签名确认本人后，直接设新密码
 * - 连续输错 MAX_FAILS 次，锁定 LOCK_MINUTES 分钟
 * - 支付密码不是钱包密码；平台任何时候都不会索要钱包密码或助记词
 */

export const PIN_LENGTH = 6
export const MAX_FAILS = 5
export const LOCK_MINUTES = 30
const ITERATIONS = 120_000
const KEY = (player: string) => `wukong-pay-pin:${player.toLowerCase()}`

export type PinRecord = { hash: string; salt: string; fails: number; lockedUntil?: number; setAt: number }
export type Store = { get(key: string): string | null; set(key: string, value: string): void }
export type VerifyResult = { ok: true } | { ok: false; reason: 'unset' } | { ok: false; reason: 'wrong'; left: number } | { ok: false; reason: 'locked'; until: number }

const browserStore: Store = {
  get: key => { try { return localStorage.getItem(key) } catch { return null } },
  set: (key, value) => { try { localStorage.setItem(key, value) } catch {} },
}

const hex = (bytes: ArrayBuffer | Uint8Array) => Array.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')
const unhex = (text: string) => new Uint8Array((text.match(/../g) ?? []).map(h => parseInt(h, 16)))

async function derive(pin: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, key, 256))
}

/** 是不是 6 位数字 */
export const isPin = (pin: string) => new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)

/** 太简单的密码：全部相同（111111），或连续递增、递减（123456、654321、012345…） */
export function weakPin(pin: string) {
  if (!isPin(pin)) return false
  const d = [...pin].map(Number)
  const steps = d.slice(1).map((v, i) => v - d[i])
  return steps.every(s => s === 0) || steps.every(s => s === 1) || steps.every(s => s === -1)
}

/** 新密码哪里不合规；合规返回空串 */
export function pinProblem(pin: string, again?: string) {
  if (!isPin(pin)) return `支付密码必须是 ${PIN_LENGTH} 位数字。`
  if (weakPin(pin)) return '密码太简单了，不能用连续或重复的数字（如 123456、111111）。'
  if (again !== undefined && pin !== again) return '两次输入的密码不一致，请重新设置。'
  return ''
}

const read = (player: string, store: Store): PinRecord | null => {
  try {
    const data = JSON.parse(store.get(KEY(player)) ?? 'null') as PinRecord | null
    return data && typeof data.hash === 'string' && typeof data.salt === 'string' ? { ...data, fails: Number.isSafeInteger(data.fails) ? data.fails : 0 } : null
  } catch { return null }
}
const write = (player: string, data: PinRecord, store: Store) => store.set(KEY(player), JSON.stringify(data))

export const hasPin = (player: string, store: Store = browserStore) => !!player && !!read(player, store)

/** 锁定到什么时候（没锁返回 0） */
export function lockedUntil(player: string, now = Date.now(), store: Store = browserStore) {
  const data = read(player, store)
  return data?.lockedUntil && data.lockedUntil > now ? data.lockedUntil : 0
}

async function save(player: string, pin: string, now: number, store: Store) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  write(player, { hash: await derive(pin, salt), salt: hex(salt), fails: 0, setAt: now }, store)
}

/** 第一次设置（已经设过就拒绝，要走「修改」或「忘记重设」） */
export async function setPin(player: string, pin: string, again: string, now = Date.now(), store: Store = browserStore): Promise<string> {
  if (!player) return '请先连接钱包。'
  if (read(player, store)) return '已经设置过支付密码，请用「修改支付密码」。'
  const problem = pinProblem(pin, again)
  if (problem) return problem
  await save(player, pin, now, store)
  return ''
}

/** 校验支付密码：输错计数，满 MAX_FAILS 次锁定 LOCK_MINUTES 分钟；输对清零 */
export async function verifyPin(player: string, pin: string, now = Date.now(), store: Store = browserStore): Promise<VerifyResult> {
  const data = read(player, store)
  if (!data) return { ok: false, reason: 'unset' }
  if (data.lockedUntil && data.lockedUntil > now) return { ok: false, reason: 'locked', until: data.lockedUntil }
  const fails = data.lockedUntil ? 0 : data.fails      // 锁定期满，重新计数
  if (isPin(pin) && await derive(pin, unhex(data.salt)) === data.hash) {
    write(player, { ...data, fails: 0, lockedUntil: undefined }, store)
    return { ok: true }
  }
  const next = fails + 1
  if (next >= MAX_FAILS) {
    const until = now + LOCK_MINUTES * 60_000
    write(player, { ...data, fails: 0, lockedUntil: until }, store)
    return { ok: false, reason: 'locked', until }
  }
  write(player, { ...data, fails: next, lockedUntil: undefined }, store)
  return { ok: false, reason: 'wrong', left: MAX_FAILS - next }
}

/** 修改：旧密码对了才换新的（旧密码输错同样计入失败次数） */
export async function changePin(player: string, old: string, pin: string, again: string, now = Date.now(), store: Store = browserStore): Promise<string> {
  const problem = pinProblem(pin, again)
  if (problem) return problem
  const check = await verifyPin(player, old, now, store)
  if (!check.ok) return check.reason === 'unset' ? '还没有设置支付密码。' : verifyMessage(check)
  if (old === pin) return '新密码不能和旧密码相同。'
  await save(player, pin, now, store)
  return ''
}

/** 忘记重设：调用前必须已经完成钱包签名（由调用方负责）；会清掉锁定 */
export async function resetPin(player: string, pin: string, again: string, now = Date.now(), store: Store = browserStore): Promise<string> {
  if (!player) return '请先连接钱包。'
  const problem = pinProblem(pin, again)
  if (problem) return problem
  await save(player, pin, now, store)
  return ''
}

const clock = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
/** 校验失败时给用户看的话 */
export function verifyMessage(result: VerifyResult) {
  if (result.ok) return ''
  if (result.reason === 'unset') return '还没有设置支付密码。'
  if (result.reason === 'locked') return `支付密码连续输错 ${MAX_FAILS} 次，已锁定 ${LOCK_MINUTES} 分钟，${clock(result.until)} 后再试。`
  return `支付密码错误，还可以再试 ${result.left} 次。`
}
