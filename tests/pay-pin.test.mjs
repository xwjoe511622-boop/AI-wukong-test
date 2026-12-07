import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
process.env.NEXT_PUBLIC_WUKONG_TRIAL = '1'
const require = createRequire(import.meta.url)
require('../scripts/register-typescript.cjs')
const { setPin, verifyPin, changePin, resetPin, hasPin, lockedUntil, weakPin, pinProblem, MAX_FAILS, LOCK_MINUTES } = require('../lib/pay-pin.ts')
const { depositAddressFor, isBscAddress } = require('../lib/deposit.ts')

const memory = () => { const m = new Map(); return { get: k => m.get(k) ?? null, set: (k, v) => m.set(k, v), raw: m } }
const P = '0x' + 'ab'.repeat(20)

test('太简单的密码不能用：全部相同、连续递增或递减；必须 6 位数字', () => {
  for (const pin of ['111111', '000000', '123456', '654321', '012345', '345678']) assert.equal(weakPin(pin), true, pin)
  for (const pin of ['258013', '135790', '112233']) assert.equal(weakPin(pin), false, pin)
  assert.match(pinProblem('12345'), /6 位数字/)
  assert.match(pinProblem('12a456'), /6 位数字/)
  assert.match(pinProblem('258013', '258014'), /不一致/)
  assert.equal(pinProblem('258013', '258013'), '')
})

test('第一次设置不用签名；只存加盐哈希，不存明文；设过就不能再走「设置」', async () => {
  const store = memory()
  assert.equal(hasPin(P, store), false)
  assert.equal(await setPin(P, '258013', '258013', 0, store), '')
  assert.equal(hasPin(P, store), true)
  const saved = [...store.raw.values()][0]
  assert.ok(!saved.includes('258013'))
  assert.match(await setPin(P, '135790', '135790', 0, store), /已经设置过/)
  assert.deepEqual(await verifyPin(P, '258013', 0, store), { ok: true })
})

test('连续输错 5 次锁定 30 分钟；锁定期内输对也不行；期满重新计数；输对清零', async () => {
  const store = memory(); const t0 = 1_000_000
  await setPin(P, '258013', '258013', t0, store)
  for (let i = 1; i < MAX_FAILS; i++) assert.deepEqual(await verifyPin(P, '000001', t0, store), { ok: false, reason: 'wrong', left: MAX_FAILS - i })
  const locked = await verifyPin(P, '000001', t0, store)
  assert.equal(locked.reason, 'locked'); assert.equal(locked.until, t0 + LOCK_MINUTES * 60_000)
  assert.equal((await verifyPin(P, '258013', t0 + 1000, store)).reason, 'locked')
  assert.equal(lockedUntil(P, t0 + 1000, store), t0 + LOCK_MINUTES * 60_000)
  const after = t0 + LOCK_MINUTES * 60_000 + 1
  assert.deepEqual(await verifyPin(P, '000001', after, store), { ok: false, reason: 'wrong', left: MAX_FAILS - 1 })
  assert.deepEqual(await verifyPin(P, '258013', after, store), { ok: true })
  assert.deepEqual(await verifyPin(P, '000001', after, store), { ok: false, reason: 'wrong', left: MAX_FAILS - 1 })
})

test('修改要旧密码；忘记重设（钱包签名后）直接设新密码并解除锁定', async () => {
  const store = memory()
  await setPin(P, '258013', '258013', 0, store)
  assert.match(await changePin(P, '999999', '135790', '135790', 0, store), /错误/)
  assert.match(await changePin(P, '258013', '258013', '258013', 0, store), /不能和旧密码相同/)
  assert.equal(await changePin(P, '258013', '135790', '135790', 0, store), '')
  assert.deepEqual(await verifyPin(P, '135790', 0, store), { ok: true })
  for (let i = 0; i < MAX_FAILS; i++) await verifyPin(P, '000001', 5, store)
  assert.ok(lockedUntil(P, 6, store))
  assert.equal(await resetPin(P, '470259', '470259', 6, store), '')
  assert.equal(lockedUntil(P, 7, store), 0)
  assert.deepEqual(await verifyPin(P, '470259', 7, store), { ok: true })
})

test('专属充值地址：BSC 地址格式，同一账户每次一样，不同账户不同', () => {
  const a = depositAddressFor(P)
  assert.ok(isBscAddress(a))
  assert.equal(depositAddressFor(P), a)
  assert.notEqual(depositAddressFor('0x' + 'cd'.repeat(20)), a)
  assert.equal(depositAddressFor(''), '')
  assert.equal(isBscAddress('0x123'), false)
  assert.equal(isBscAddress('TQ' + 'a'.repeat(32)), false)
})
