# 客服留言接口说明（给后端）

前端已经做好「给客服留言」和「我的留言」。后端提供下面两个接口，并把接口根地址配到前端环境变量 `NEXT_PUBLIC_SUPPORT_API`（例如 `https://api.example.com/support`），入口就会自动出现。**没配之前，正式版不显示留言入口。**

前端代码：`lib/support-tickets.ts`、`components/support-ticket.tsx`。

## 1. 提交留言

`POST {API}/tickets`，`multipart/form-data`

| 字段 | 类型 | 说明 |
|---|---|---|
| `type` | string | 问题类型（中文名），见下方类型表 |
| `typeIndex` | string | 类型序号 0–6 |
| `content` | string | 问题描述，5–1000 字 |
| `uid` | string | 用户 7 位 UID |
| `address` | string | 用户钱包地址 |
| `lang` | string | `zh` 或 `en`，用户当时的界面语言 |
| `images` | file，可多个 | 截图，0–3 张。前端已压缩为长边 ≤1600px 的 JPEG，一般几百 KB |

成功返回 `200`，body 为一条留言（格式见第 3 节），`status` 为 `pending`。失败返回非 2xx，前端会提示「提交失败，内容还在」。

建议后端：
- 再校验一遍字数、图片数量（≤3）和单张大小（建议 ≤5MB）、文件类型（只收图片）；
- 同一地址限频，例如 1 分钟 1 条、1 天 20 条；
- 留言编号 `id` 短一点，方便用户报给客服，例如 `T` + 8 位数字。

## 2. 我的留言

`GET {API}/tickets?address=0x...`

返回该地址的留言数组（前端按时间倒序显示）。

## 3. 留言格式

```json
{
  "id": "T12345678",
  "type": 0,
  "content": "充值 100 USDT 三小时没到账，哈希 0xabc…",
  "images": ["https://cdn.example.com/tickets/T12345678-1.jpg"],
  "uid": "4111011",
  "address": "0xf751…08d6",
  "createdAt": 1797240000000,
  "status": "pending",
  "reply": "您好，已核实到账，请刷新资产页。",
  "repliedAt": 1797243600000
}
```

- `type`：类型序号（数字）
- `images`：图片的可访问地址
- `createdAt` / `repliedAt`：毫秒时间戳
- `status`：`pending` 待处理 / `replied` 客服已回复 / `closed` 已解决
- `reply`、`repliedAt`：客服回复后才有

## 4. 问题类型

| 序号 | 中文 | English |
|---|---|---|
| 0 | 充值 / 提现 | Deposit / withdrawal |
| 1 | 打款 / 收款 | Payment / receipt |
| 2 | 召唤 | Summoning |
| 3 | 修炼 / 传承 | Training / passing on |
| 4 | 转账 | Transfer |
| 5 | 团队奖励 | Team rewards |
| 6 | 账户 / 其他 | Account / other |

## 5. 客服后台需要

- 留言列表：按状态、类型、时间筛选；能按 UID、地址、编号搜索；
- 留言详情：看描述、截图大图、UID、地址、提交时间；最好能一键跳到这个用户的交易和资产记录；
- 回复：填写回复内容，状态改为「客服已回复」；可以标记「已解决」；
- 记录是哪位客服处理的。

## 6. 安全

- **身份校验**：`GET /tickets` 只能看自己的留言，请用登录态或钱包签名校验 `address`，不要只信 query 参数；`POST` 同理。
- 截图里可能有余额、地址等信息：图片地址不要能被随便猜到（用随机文件名或带签名的临时链接）。
- 前端已提醒用户不要在留言里写助记词、私钥、支付密码；后台看到类似内容，建议提醒用户并删除。
- 跨域：允许前端域名的 CORS。
