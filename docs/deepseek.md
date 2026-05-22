# 会话总结 — 2024 项目初始化

## 完成事项

按时间顺序，本次会话对 `basic/` 项目做了以下四件事：

### 1. README.md — 项目文档

在无任何说明文档的情况下，通读了整个代码库（小程序 3 个页面 + 4 个 utils，后端 2 个路由 + 4 个 service），写出了覆盖以下章节的 README：

- **功能概览** — 语音对话、文字对话、扫码支付三大模块
- **项目结构** — miniprogram / server 双端目录树
- **架构流程图** — 录音 → ASR → DeepSeek → TTS → 播放 的完整数据链路
- **快速开始** — 环境要求 → API Key 获取 → 后端启动 → 小程序导入，四步上线
- **百度 Key 获取指引** — 具体到控制台路径和免费额度说明
- **API 文档** — 4 个接口的请求方式、参数、返回格式
- **使用指南** — 每个功能在手机上的操作步骤
- **常见问题** — 三类典型排障场景

所有内容基于实际代码，未做任何猜测。

### 2. app.json — 权限声明修正

发现问题：`app.json` 的 `permission` 字段中放置了 `scope.record` 和 `scope.camera`，这在微信小程序规范中无效（`permission` 仅接受 `scope.userLocation` 等定位 scope）。

修正：
- 移除整个 `permission` 对象
- 将麦克风和摄像头能力声明移至 `requiredPrivateInfos`，使用正确键名 `"record"` 和 `"camera"`
- 移除未使用的 `"chooseLocation"`

运行时权限获取（`wx.authorize`、`wx.scanCode`）已存在于页面代码中，无需改动。

### 3. .gitignore — 敏感/生成文件排除

- `server/.env` — API 密钥不入库
- `node_modules/` — npm 依赖
- `server/uploads/*` — 运行时音频文件（保留 `.gitkeep` 跟踪空目录）
- `.DS_Store` / `Thumbs.db` / 编辑器临时文件
- `miniprogram/.package.json` — 微信开发者工具生成

同步创建了 `server/uploads/.gitkeep`，确保目录在 clone 后立即可用（multer 不会自动创建目录）。

### 4. git commit — 初始化提交

根提交 `50f2e85`，包含 35 个文件，3845 行。提交信息：`feat: init AI voice assistant (WeiChat mini-program + Express backend)`

---

## 项目架构总览

```
用户端（微信小程序）              服务端（Express）
─────────────────────          ──────────────────
pages/index/  首页入口
pages/chat/   语音/文字对话  ──→  POST /api/chat/voice  (ASR → DeepSeek → TTS)
              录音 → 上传        POST /api/chat/text    (DeepSeek only)
pages/pay/    扫码支付      ──→  POST /api/pay          (mock)
                                GET  /api/health
```

## 技术栈

| 层 | 选型 | 说明 |
|----|------|------|
| 前端框架 | 微信小程序原生 | WXML/WXSS/JS，无构建工具 |
| 后端框架 | Express.js (CJS) | Node 18+ `--watch` 热重载 |
| AI 对话 | DeepSeek API | `deepseek-chat` 模型，system prompt 名为"小智" |
| 语音识别 | 百度 ASR | 短语音识别，16kHz WAV |
| 语音合成 | 百度 TTS | 短文本合成 → MP3，女声 |
| 鉴权 | 百度 OAuth2 | client_credentials 模式，access_token 内存缓存 |
| 文件上传 | Multer | 10MB 上限，wav/mp3/aac/m4a/pcm |
| HTTP 客户端 | Axios | 后端所有外部调用统一使用 |

## 关键设计决策

- **无数据库** — 支付模块完全 mock，订单列表始终为空，无需持久化
- **音频不清理** — 用户上传的原始音频保留在 `uploads/`，仅失败时删除（`chat.js` 第 48 行）；TTS 生成的音频永久保留
- **百度 token 缓存** — 有效期 30 天，提前 60 秒刷新，避免并发下频繁获取（`baidu-auth.js`）
- **TTS 文本截断** — 百度限制 1024 字节，代码中按 500 字截断（`tts.js` 第 11 行）
- **DeepSeek system prompt** — 口语化中文回复，100 字内，自称"小智"（`deepseek.js`）
- **无测试、无 lint、无 TypeScript** — 纯 JS，靠 `console.log('[Tag]')` 调试
