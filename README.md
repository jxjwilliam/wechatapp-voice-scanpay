# AI 语音助手（微聊）

基于微信小程序 + Express 后端构建的智能语音助手，集成 DeepSeek 大模型对话、百度语音识别/合成、模拟扫码支付。

## 功能概览

| 功能 | 描述 |
|------|------|
| 语音对话 | 长按录音 → 语音识别 → DeepSeek 回复 → 语音合成播放 |
| 文字对话 | 纯文本与 DeepSeek 大模型实时交流 |
| 扫码支付 | 模拟微信扫码支付流程，含密码验证、订单记录 |

## 项目结构

```
basic/
├── miniprogram/            # 微信小程序前端
│   ├── app.js / app.json   # 应用入口与配置
│   ├── pages/
│   │   ├── index/          # 首页（导航入口）
│   │   ├── chat/           # 语音/文字对话页
│   │   └── pay/            # 扫码支付页
│   └── utils/
│       ├── api.js          # HTTP 请求封装
│       ├── recorder.js     # 录音管理器
│       └── audio.js        # 音频播放器
├── server/                 # Express 后端服务
│   ├── src/
│   │   ├── index.js        # 服务入口 & 中间件
│   │   ├── routes/
│   │   │   ├── chat.js     # /api/chat 对话接口
│   │   │   └── payment.js  # /api/pay  支付接口
│   │   └── services/
│   │       ├── deepseek.js # DeepSeek API 调用
│   │       ├── asr.js      # 百度语音识别 (ASR)
│   │       ├── tts.js      # 百度语音合成 (TTS)
│   │       └── baidu-auth.js # 百度 access_token 管理
│   ├── uploads/            # 音频文件存储
│   └── .env.example        # 环境变量模板
└── docs/
    └── doubao.md           # 产品设计文档
```

## 架构流程

```
用户长按录音 → 小程序录音 → 上传音频到后端
                                    ↓
        百度 ASR 语音识别 ←── 后端 /api/chat/voice
                ↓
        DeepSeek 大模型对话
                ↓
        百度 TTS 语音合成 → 返回音频 URL
                                    ↓
        小程序自动下载播放 ←── AI 语音回复
```

## Visual Overview

Below are quick visual references for the main flows and screenshots. Replace these placeholder images in `assets/` with high-quality PNGs when available.

![Flow Diagram](assets/1.png)

![Architecture](assets/2.png)

![Quickstart](assets/3.png)

![Features](assets/4.png)


## 快速开始

### 1. 环境要求

- **Node.js** ≥ 18
- **微信开发者工具**（[下载](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)）
- **DeepSeek API Key**（[获取](https://platform.deepseek.com/api_keys)）
- **百度智能云账号**（[注册](https://console.bce.baidu.com)）

### 2. 配置 API Key

```bash
cd server
cp .env.example .env
```

编辑 `server/.env`，填入你的密钥：

```env
# DeepSeek API（必须）
DEEPSEEK_API_KEY=sk-your-deepseek-api-key

# 百度智能云 - 语音识别 & 语音合成（必须）
# 注册地址: https://console.bce.baidu.com
# 免费额度: ASR 5万次/天, TTS 5万次/天
BAIDU_API_KEY=your-baidu-api-key
BAIDU_SECRET_KEY=your-baidu-secret-key

# 服务端口（可选，默认 3000）
PORT=3000
```

**获取百度 API Key 步骤：**

1. 登录 [百度智能云控制台](https://console.bce.baidu.com)
2. 进入「语音技术」→ 创建应用
3. 获取 `API Key` 和 `Secret Key`
4. 免费领取语音识别/合成资源包

### 3. 启动后端

```bash
cd server
npm install
npm run dev      # 开发模式（热重载）
# 或
npm start        # 生产模式
```

启动后终端输出：

```
🚀 AI语音助手后端已启动: http://localhost:3000
   语音对话: POST /api/chat/voice
   模拟支付: POST /api/pay
```

### 4. 配置小程序

1. 打开**微信开发者工具**，导入 `miniprogram/` 目录
2. 在 `miniprogram/app.js` 中修改后端地址：

```js
globalData: {
  serverUrl: 'http://你的本机IP:3000',  // 例如 http://192.168.1.100:3000
}
```

> **注意**：微信开发者工具中需关闭域名校验：设置 → 项目设置 → 勾选「不校验合法域名」

3. 点击编译运行

## API 接口

### 语音对话

```
POST /api/chat/voice
Content-Type: multipart/form-data

参数:
  audio  - 音频文件 (.wav / .mp3 / .aac / .m4a / .pcm, 最大 10MB)

返回:
{
  "success": true,
  "data": {
    "userText": "今天天气怎么样",
    "text": "今天天气不错，适合出门走走~",
    "audioUrl": "/uploads/uuid.mp3"
  }
}
```

### 文字对话

```
POST /api/chat/text
Content-Type: application/json

参数:
  { "message": "你好，讲个笑话" }

返回:
{
  "success": true,
  "data": { "text": "……" }
}
```

### 模拟支付

```
POST /api/pay
Content-Type: application/json

参数:
  { "qrContent": "...", "amount": 1.00, "password": "123456" }

返回:
{
  "success": true,
  "data": {
    "orderId": "PAY1700000000000",
    "amount": "1.00",
    "time": "2024-01-01T00:00:00.000Z",
    "message": "支付成功"
  }
}
```

### 健康检查

```
GET /api/health → { "status": "ok", "timestamp": "..." }
```

## 使用指南

### 语音对话

1. 切换到「语音对话」Tab
2. **长按**「按住说话」按钮开始录音
3. 说你想说的话，**松手**自动发送
4. 等待 AI 识别 → 思考 → 回复
5. AI 回复自动语音播放，点击气泡可重新播放

### 文字对话（备用）

1. 点击右下角键盘图标切换到文字模式
2. 输入文字，发送

### 扫码支付

1. 切换到「支付」Tab
2. 点击「扫一扫」扫描二维码（Demo 中可扫任意二维码测试）
3. 输入支付金额
4. 点击「确认支付」输入 6 位支付密码（Demo 中任意 6 位数字均通过）
5. 查看支付结果

## 技术栈

| 层 | 技术 |
|----|------|
| 前端 | 微信小程序原生框架 |
| 后端 | Express.js |
| AI 对话 | DeepSeek API (`deepseek-chat`) |
| 语音识别 | 百度 ASR 短语音识别 |
| 语音合成 | 百度 TTS 短文本合成 |
| 文件上传 | Multer |

## 常见问题

### 语音识别失败？

- 确认百度 API Key / Secret Key 正确且已领取免费额度
- 检查音频格式：当前使用 pcm/16000Hz/单声道，小程序录音默认符合
- 如果用 MacBook 内置麦克风，尽量戴耳机或降低外放音量，避免扬声器回声影响识别
- 查看后端控制台日志排查具体错误

### 上传或超时问题

- 若开发者工具中遇到 `timeout` 或 `上传失败`，先确认 `miniprogram/app.js` 的 `globalData.serverUrl` 指向运行中的后端（同一局域网），并且微信开发者工具已关闭域名校验。
- 后端日志（`server` 目录终端）通常会显示更具体的错误堆栈（ASR / TTS / DeepSeek 请求失败）。

If you want, I can replace the placeholder PNGs with real screenshots if you upload them, or I can generate simple illustrative diagrams.

### 后端无法连接？

- 确认后端已启动且端口未被占用
- 小程序 `app.js` 中 `serverUrl` 是否指向正确 IP
- 手机与电脑需在同一局域网
- 微信开发者工具需关闭域名校验

### DeepSeek 无响应？

- 确认 `DEEPSEEK_API_KEY` 有效且有可用余额
- 检查网络能否访问 `https://api.deepseek.com`

## License

MIT
