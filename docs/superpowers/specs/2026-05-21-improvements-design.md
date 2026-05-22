# 微聊 核心改进设计文档

日期: 2026-05-21
状态: 设计稿

## 概述

对微聊（WeiChat）AI 语音助手进行 5 项核心改进，提升对话体验、系统健壮性和用户体验。

## 一、对话上下文记忆

### 目标

- 用户能与 AI 进行多轮连续对话，AI 能记住前文内容
- 每次请求携带最近 N 轮消息，历史超出时自动截断（保留最近 10 轮）

### 架构

新增 `server/src/services/session.js`，服务端内存会话管理：

```
sessionStore = Map<sessionId, SessionState>

SessionState {
  id: string        // UUID
  messages: Array   // { role: 'user'|'assistant', content: string }
  lastActive: number // Date.now()
}
```

### 流程

```
客户端 → POST /api/chat/voice (multipart + sessionId)
  → session.js: getOrCreate(sessionId)
     - 无 sessionId → 创建新会话，生成 UUID 返回
     - 有 sessionId → 查找会话，更新 lastActive
  → 追加用户消息到 messages[]
  → 取最近 10 轮（含当前）传给 deepseek.js
  → deepseek.js 接收完整 messages[]，不再只传单条
  → AI 回复追加到 messages[]
  → 返回 { success, data: { userText, text, audioUrl, sessionId } }
```

### session.js 接口

```js
create()              // 创建新会话，返回 { id, messages: [] }
getOrCreate(id)       // 查找或创建
addMessage(id, role, content)  // 追加消息
getHistory(id, limit) // 取最近 N 轮对话
cleanup()             // 清理过期会话（TTL = 30 分钟）
```

### 过期策略

- 每 5 分钟扫描一次（`setInterval`）
- 超过 30 分钟未活动的会话删除
- `cleanup()` 为幂等操作，无副作用

### 文件改动

| 文件 | 类型 | 改动内容 |
|------|------|----------|
| `server/src/services/session.js` | **新增** | 会话管理类 |
| `server/src/services/deepseek.js` | 修改 | `chat(userMessage)` → `chat(messages)` |
| `server/src/routes/chat.js` | 修改 | voice/text 路由集成 session 层 |
| `miniprogram/app.js` | 修改 | globalData 持久化 sessionId |
| `miniprogram/pages/chat/chat.js` | 修改 | 请求附带 sessionId |
| `miniprogram/utils/api.js` | 修改 | request/uploadFile 支持附加 header |

### 边界 & 错误处理

- sessionId 无效/过期 → 静默创建新会话（不报错）
- sessionStore 内存泄漏防护 → TTL 扫描保障
- 并发安全 → JavaScript 单线程模型，无需锁

---

## 二、上传文件清理

### 目标

- 用户原始音频文件在 ASR 完成后立即删除
- TTS 生成的 MP3 超过 1 小时后自动清理
- 避免磁盘空间无限增长

### 策略

1. **立即清理**：取消注释 `chat.js#L76` 的 `fs.unlink(audioFile.path, ...)`
2. **TTL 清理**：新增 `cleanup.js` 定时扫描上传目录

### cleanup.js 设计

```js
// server/src/services/cleanup.js
const CLEANUP_INTERVAL = 10 * 60 * 1000;  // 每 10 分钟
const FILE_TTL = 60 * 60 * 1000;           // 文件保留 1 小时
const TARGET_EXT = '.mp3';                 // 只清理 TTS 生成的文件

function startCleanup(uploadsDir) {
  setInterval(() => {
    // 扫描目录，删除创建时间 > 1h 的 .mp3 文件
    // 错误只打日志，不中断
  }, CLEANUP_INTERVAL);
}
```

### 文件改动

| 文件 | 类型 | 改动内容 |
|------|------|----------|
| `server/src/routes/chat.js` | 修改 | 取消注释第 76 行 |
| `server/src/services/cleanup.js` | **新增** | TTL 文件清理 |
| `server/src/index.js` | 修改 | 启动时调用 `startCleanup()` |

### 安全边界

- 只删除 `.mp3` 后缀文件，不碰其他类型
- 使用 `fs.stat()` 获取文件创建时间，非内存跟踪
- 删除失败只写日志，不抛异常

---

## 三、修复滚动到底部

### 问题现状

`_scrollToBottom()` 使用 `wx.pageScrollTo()`，但消息列表是 `<scroll-view>`，该 API 只能滚动整页，对 scroll-view 内部无效。新消息出现后用户需要手动下拉才能看到。

### 修复方案

利用 scroll-view 的 `scroll-into-view` 属性：

```wxml
<!-- chat.wxml 修改 -->
<scroll-view class="msg-list" scroll-y enhanced 
             show-scrollbar="{{false}}"
             scroll-into-view="{{scrollToId}}">
  ...
  <view id="msg-bottom"></view>
</scroll-view>
```

```js
// chat.js — 删除 _scrollToBottom()，改为：
onMessageAdd() {
  this.setData({ scrollToId: 'msg-bottom' });
  wx.nextTick(() => this.setData({ scrollToId: '' }));
}
```

### 文件改动

| 文件 | 改动 |
|------|------|
| `chat.wxml` | scroll-view 增加 scroll-into-view 属性 |
| `chat.js` | 删除 `_scrollToBottom()`，改用 scrollToId 设置 |

---

## 四、Axios 超时配置

### 目标

所有外部 API 请求设置合理的超时时间，避免网络故障导致请求永久挂起。

### 超时配置

| 服务 | 超时 | 文件 |
|------|------|------|
| 百度 ASR | 15000ms | `asr.js` |
| DeepSeek | 30000ms | `deepseek.js` |
| 百度 TTS | 15000ms | `tts.js` |
| 百度 OAuth | 10000ms | `baidu-auth.js` |

### 实现方式

每个 axios.post 调用增加 `timeout` 配置项：

```js
// 修改前
await axios.post(url, data, { headers });

// 修改后
await axios.post(url, data, { headers, timeout: 15000 });
```

### 文件改动

| 文件 | 改动 |
|------|------|
| `asr.js` | 加 `timeout: 15000` |
| `deepseek.js` | 加 `timeout: 30000` |
| `tts.js` | 加 `timeout: 15000` |
| `baidu-auth.js` | 加 `timeout: 10000` |

超时后 axios 抛 `ECONNABORTED` 错误，由已有 try/catch 链处理。

---

## 五、多阶段加载提示

### 目标

语音对话过程中（ASR → LLM → TTS 约 3-8 秒），用户能感知当前进度，而非固定不变的"AI 思考中"。

### 实现方案

采用**客户端模拟阶段切换**（无后端改动），基于平均耗时预估：

| 阶段 | 提示文字 | 预估耗时 |
|------|----------|----------|
| 1 | 正在识别语音... | 0 - 2s |
| 2 | AI 思考中... | 2 - 5s |
| 3 | 生成语音回复... | 5 - 7s |

### WXML 改动

```wxml
<!-- 替换当前 thinking 块 -->
<view class="msg-item msg-ai" wx:if="{{isThinking}}">
  <view class="msg-avatar">🤖</view>
  <view class="msg-bubble bubble-ai thinking">
    <text class="thinking-text">{{thinkingText}}</text>
    <view class="thinking-dots">
      <view class="dot"></view>
      <view class="dot"></view>
      <view class="dot"></view>
    </view>
  </view>
</view>
```

### JS 改动

```js
// _handleVoice 中增加阶段切换
const stages = ['正在识别语音...', 'AI 思考中...', '生成语音回复...'];
this.setData({ isThinking: true, thinkingText: stages[0] });
let stageIdx = 0;
const stageTimer = setInterval(() => {
  stageIdx++;
  if (stageIdx < stages.length) {
    this.setData({ thinkingText: stages[stageIdx] });
  } else {
    clearInterval(stageTimer);
  }
}, 2000);

// 请求完成时
clearInterval(stageTimer);
this.setData({ isThinking: false });
```

### 文件改动

| 文件 | 改动 |
|------|------|
| `chat.wxml` | 思考提示块增加阶段文字 |
| `chat.wxss` | thinking-text 样式 |
| `chat.js` | 阶段切换逻辑 |

---

## 无改动的项目

以下 AGENTS.md 提及的不做改动（符合项目约定）：

- TypeScript 迁移（项目为纯 JS）
- 测试框架（项目无测试目录）
- ESLint/Prettier 配置（项目无 linter）
- 日志库（沿用 `console.log('[Tag]')` 模式）

---

## 变更文件清单汇总

| 操作 | 文件 |
|------|------|
| **新增** | `server/src/services/session.js` |
| **新增** | `server/src/services/cleanup.js` |
| 修改 | `server/src/services/deepseek.js` |
| 修改 | `server/src/services/asr.js` |
| 修改 | `server/src/services/tts.js` |
| 修改 | `server/src/services/baidu-auth.js` |
| 修改 | `server/src/routes/chat.js` |
| 修改 | `server/src/index.js` |
| 修改 | `miniprogram/app.js` |
| 修改 | `miniprogram/utils/api.js` |
| 修改 | `miniprogram/pages/chat/chat.js` |
| 修改 | `miniprogram/pages/chat/chat.wxml` |
| 修改 | `miniprogram/pages/chat/chat.wxss` |

共 2 个新文件 + 11 个修改文件。
