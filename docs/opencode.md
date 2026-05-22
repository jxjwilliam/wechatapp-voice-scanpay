# 微聊 (WeiChat) 核心改进

基于 2026-05-21 设计文档 `docs/superpowers/specs/2026-05-21-improvements-design.md`。

## 1. 对话上下文记忆

**目标**: 多轮连续对话，AI 记住前文。

`server/src/services/session.js` — 内存 Map 管理会话：
- 第一次请求创建 `sessionId`，后续请求通过 `X-Session-Id` header 携带
- 保留最近 10 轮对话 (`user` + `assistant` 成对)
- 30 分钟无活动自动过期（每 5 分钟扫描）
- 客户端 `app.js` 用 `wx.setStorageSync` 持久化 `sessionId`

客户端 `utils/api.js` 自动注入 `X-Session-Id` header，服务端返回 `sessionId` 后客户端保存。

**涉及文件**: session.js (新), deepseek.js, routes/chat.js, app.js, api.js, chat.js (page)

## 2. 上传文件清理

**目标**: 防止 `uploads/` 磁盘无限膨胀。

- `routes/chat.js:76` — ASR 完成后立即 `fs.unlink` 删除原始上传音频
- `services/cleanup.js` (新) — 每 10 分钟扫描 `uploads/`，删除创建超过 1 小时的 `.mp3` (仅 TTS 文件)

**涉及文件**: cleanup.js (新), routes/chat.js, index.js

## 3. 修复滚动到底部

**目标**: 新消息出现时 `<scroll-view>` 自动滚动到底部。

改用 `scroll-into-view="{{scrollToId}}"` 绑定到 `#msg-bottom` 锚点，代替原先错误的 `wx.pageScrollTo`。

**涉及文件**: chat.wxml, chat.js

## 4. Axios 超时

**目标**: 外部 API 挂起时请求不会永久阻塞。

| 服务 | 超时 |
|------|------|
| 百度 ASR | 15s |
| DeepSeek | 30s |
| 百度 TTS | 15s |
| 百度 OAuth | 10s |

**涉及文件**: asr.js, deepseek.js, tts.js, baidu-auth.js

## 5. 多阶段加载提示

**目标**: 语音处理时展示进度阶段，而不是固定 "AI 思考中"。

客户端定时器每 2s 切换提示文字：
- 0-2s: "正在识别语音..."
- 2-5s: "AI 思考中..."
- 5-7s: "生成语音回复..."

**涉及文件**: chat.wxml, chat.wxss, chat.js

---

## 文件变更总览

| 操作 | 文件 | 归属改进 |
|------|------|----------|
| 新增 | `server/src/services/session.js` | 1 |
| 新增 | `server/src/services/cleanup.js` | 2 |
| 修改 | `server/src/services/deepseek.js` | 1 |
| 修改 | `server/src/routes/chat.js` | 1, 2 |
| 修改 | `server/src/index.js` | 2 |
| 修改 | `miniprogram/app.js` | 1 |
| 修改 | `miniprogram/utils/api.js` | 1 |
| 修改 | `miniprogram/pages/chat/chat.js` | 1, 3, 5 |
| 修改 | `miniprogram/pages/chat/chat.wxml` | 3, 5 |
| 修改 | `miniprogram/pages/chat/chat.wxss` | 5 |
| 修改 | `server/src/services/asr.js` | 4 |
| 修改 | `server/src/services/tts.js` | 4 |
| 修改 | `server/src/services/baidu-auth.js` | 4 |
