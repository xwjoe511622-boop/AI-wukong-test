# 人工客服聊天接口（给后端团队）

客服中心的「转人工」打开站内聊天：用户发文字或截图，客服在后台回复，用户在同一个聊天里看到。
前端读 `NEXT_PUBLIC_SUPPORT_API` 作为接口地址；**没配这个地址时，正式版不显示「转人工」**。

## 1. 拉取消息

`GET {API}/chat/messages?address=<钱包地址>&after=<毫秒时间戳>`

- 返回这位用户 `createdAt > after` 的全部消息（包括用户自己发的和客服回的），按时间升序。
- 前端打开聊天时 `after=0` 拉全部，之后每 4 秒用最后一条的时间拉新消息。

返回：`ChatMessage[]`

```json
{
  "id": "m_123",
  "from": "user | agent | system",
  "text": "充值三小时没到账",
  "image": "https://.../screenshot.jpg",
  "createdAt": 1766140000000,
  "agentName": "客服 小悟"
}
```

`text` 和 `image` 至少有一个。`agentName` 只在客服消息上需要。`system` 用来放「客服已接入」「会话已结束」之类的提示。

## 2. 发送消息

`POST {API}/chat/messages`，`multipart/form-data`：

| 字段 | 说明 |
|---|---|
| address | 钱包地址 |
| uid | 站内 UID（由地址算出，方便客服核对） |
| lang | `zh` 或 `en` |
| text | 文字，最多 500 字（和 image 二选一） |
| image | 截图文件，前端已压成长边 ≤1600px 的 JPEG（和 text 二选一） |

返回刚存下的这条 `ChatMessage`。

## 3. 客服后台需要的能力

- 按用户列出会话，有新消息时提醒；显示 UID、钱包地址、语言。
- 能回复文字和图片，回复的 `from` 为 `agent`，带 `agentName`。
- 图片存对象存储，返回可直接访问的链接。

## 4. 安全

- 用钱包签名或站内登录态校验 `address`，避免别人冒用地址读别人的对话。
- 限制频率（比如每分钟 20 条）和图片大小（≤10 MB）。
