# AGENTS.md — 微聊 (WeiChat) AI Voice Assistant

## What This Is

WeChat mini-program + Express backend. Users record voice → Baidu ASR → DeepSeek LLM → Baidu TTS → audio reply. Also has a mock QR-pay demo page.

## Quick Start

```bash
cd server
cp .env.example .env   # then fill in API keys
npm install
npm run dev             # node --watch, hot-reload built-in
```

Frontend: Open `miniprogram/` in WeChat DevTools. Set `urlCheck: false` in project config (already done in `project.config.json`).

## Repo Layout

```
basic/
├── miniprogram/           # WeChat mini-program (native WXML/WXSS/JS, no framework)
│   ├── app.js             # Entry — edit `serverUrl` here for a different backend host
│   ├── app.json           # Pages, tabBar, permissions (microphone + camera)
│   ├── pages/
│   │   ├── index/         # Home — just 2 nav buttons
│   │   ├── chat/          # Voice/text chat — recorder → upload → play response
│   │   └── pay/           # Scan QR → enter amount → 6-digit pin → POST /api/pay
│   └── utils/
│       ├── api.js         # `request()` (JSON) and `uploadFile()` (multipart)
│       ├── recorder.js    # Wraps wx.getRecorderManager()
│       └── audio.js       # Wraps wx.createInnerAudioContext()
├── server/
│   ├── src/
│   │   ├── index.js       # Express app — CORS, static /uploads, 3 routes
│   │   ├── routes/
│   │   │   ├── chat.js    # POST /api/chat/voice — audio → ASR → LLM → TTS → URL
│   │   │   └── payment.js # POST /api/pay + GET /api/pay/orders (mock)
│   │   └── services/
│   │       ├── deepseek.js    # POST https://api.deepseek.com/v1/chat/completions
│   │       ├── asr.js         # Baidu speech-to-text API
│   │       ├── tts.js         # Baidu text-to-speech API
│   │       └── baidu-auth.js  # Baidu OAuth2 access_token with in-memory cache
│   ├── uploads/           # Runtime — audio files land here
│   └── .env / .env.example
└── docs/doubao.md         # Product design doc (NOT a spec to implement — reference only)
```

## Server — Key Details

- **CJS (`require` / `module.exports`), not ESM.** No `import`/`export`.
- **`npm run dev` uses Node 18+ `--watch` flag** — no nodemon dependency.
- **No TypeScript.** Plain JavaScript. No linter/formatter configured.
- **No tests.** No test runner, no test directory.
- **`server/uploads/`** is both multer destination and Express static directory.
- **Error flow**: `chat.js` cleans up audio files on failure (`fs.unlink`). No structured error handling besides try/catch + 500 fallback in `index.js`.
- **Max upload**: 10 MB. Allowed formats: `.wav`, `.mp3`, `.aac`, `.m4a`, `.pcm`.

## Environment Variables (`server/.env`)

| Key | Required | Source |
|---|---|---|
| `DEEPSEEK_API_KEY` | Yes | platform.deepseek.com |
| `BAIDU_API_KEY` | Yes | console.bce.baidu.com (Speech service) |
| `BAIDU_SECRET_KEY` | Yes | Same |
| `PORT` | No (default 3000) | — |

## Mini-Program — Key Details

- **`urlCheck: false`** in `project.config.json` — required for dev with a local backend on your LAN IP.
- **`serverUrl`** in `miniprogram/app.js:globalData` — must be changed from `localhost` to your machine's LAN IP for device testing.
- **No npm/webpack.** No package.json in `miniprogram/`. Pure wx API.
- **Permissions** declared in `app.json`: `scope.record` (microphone), `scope.camera` (QR scan).
- **Recording**: PCM/WAV at 16 kHz, mono, max 60 s. Min 800 ms enforced client-side.
- **Audio playback**: `wx.createInnerAudioContext()`. The server returns TTS .mp3 hosted at `/uploads/`.

## API Quick Reference

| Endpoint | Method | Body | Response |
|---|---|---|---|
| `/api/chat/voice` | POST | `multipart: audio` | `{ success, data: { userText, text, audioUrl } }` |
| `/api/pay` | POST | JSON `{ qrContent, amount, password }` | `{ success, data: { orderId, amount, ... } }` |
| `/api/pay/orders` | GET | — | `{ success, data: { orders: [], total: 0 } }` |
| `/api/health` | GET | — | `{ status: "ok", timestamp: "..." }` |

## Architecture Flow

```
User long-press record → Mini-program audio file
    → POST /api/chat/voice (multipart)
      → Baidu ASR (speech→text)
      → DeepSeek LLM (text→reply)
      → Baidu TTS (reply→mp3)
      → Save .mp3 to /uploads/ → return URL
    → Mini-program plays reply audio
```

## Style / Convention Notes

- Chinese comments throughout. Error messages in Chinese. Keep consistent.
- `console.log('[Tag] message')` pattern for service-level logging.
- Express routes use `router` pattern (not direct app handlers).
- Backend services return Promises via `axios`.
- Payment route is fully mocked — any valid 6-digit password succeeds.
- No database — all state is ephemeral (orders list always empty).
