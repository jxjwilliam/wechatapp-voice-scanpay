const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const { speechToText } = require('../services/asr');
const { textToSpeech } = require('../services/tts');
const { chat: deepseekChat } = require('../services/deepseek');
const session = require('../services/session');

const router = express.Router();

// 配置文件上传
const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', '..', 'uploads'),
  filename: (req, file, cb) => {
    const id = uuidv4();
    const ext = path.extname(file.originalname) || '.wav';
    cb(null, `${id}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.wav', '.mp3', '.aac', '.m4a', '.pcm'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`不支持的音频格式: ${ext}`));
    }
  }
});

/**
 * POST /api/chat/voice
 * 语音对话接口：接收音频 → ASR → DeepSeek → TTS → 返回音频
 */
router.post('/voice', upload.single('audio'), async (req, res) => {
  const audioFile = req.file;
  let userText = '';

  if (!audioFile) {
    return res.status(400).json({ success: false, message: '请上传音频文件' });
  }

  try {
    // Step 0: 获取/创建会话上下文
    const sessionId = req.get('X-Session-Id');
    const { id: sid } = session.getOrCreate(sessionId);

    // Step 1: 语音识别 (ASR)
    console.log('[Voice] 开始语音识别...');
    userText = await speechToText(audioFile.path);

    if (!userText || userText.trim().length === 0) {
      fs.unlink(audioFile.path, () => {});
      return res.json({
        success: false,
        message: '未能识别到语音内容，请重试'
      });
    }

    // Step 2: 追加用户消息到会话
    session.addUserMessage(sid, userText);

    // Step 3: 大模型对话（带上下文）
    console.log('[Voice] 调用 DeepSeek...');
    const context = session.getContext(sid);
    const aiText = await deepseekChat(context);

    // Step 4: 追加 AI 回复到会话
    session.addAssistantMessage(sid, aiText);

    // Step 5: 语音合成 (TTS)
    console.log('[Voice] 生成语音回复...');
    const audioBuffer = await textToSpeech(aiText);

    // Step 6: 保存 TTS 音频
    const ttsFileName = `${uuidv4()}.mp3`;
    const ttsPath = path.join(audioFile.destination, ttsFileName);
    fs.writeFileSync(ttsPath, audioBuffer);

    // Step 7: 清理用户上传的原始音频
    fs.unlink(audioFile.path, (err) => {
      if (err) console.error('[Voice] 清理原始音频失败:', err.message);
    });

    const audioUrl = `/uploads/${ttsFileName}`;

    console.log('[Voice] 对话完成!');
    res.json({
      success: true,
      data: {
        userText,
        text: aiText,
        audioUrl,
        sessionId: sid
      }
    });

  } catch (err) {
    console.error('[Voice] 处理失败:', err.message);

    // 清理上传文件
    if (audioFile && audioFile.path) {
      fs.unlink(audioFile.path, () => {});
    }

    res.status(500).json({
      success: false,
      message: `处理失败: ${err.message}`
    });
  }
});

/**
 * POST /api/chat/text
 * 文字对话接口（备用：跳过 ASR/TTS，纯文本）
 */
router.post('/text', async (req, res) => {
  const { message } = req.body;

  if (!message || message.trim().length === 0) {
    return res.status(400).json({ success: false, message: '消息不能为空' });
  }

  try {
    // 获取/创建会话上下文
    const sessionId = req.get('X-Session-Id');
    const { id: sid } = session.getOrCreate(sessionId);

    // 追加用户消息
    session.addUserMessage(sid, message);

    // 带上下文调用 DeepSeek
    const context = session.getContext(sid);
    const aiText = await deepseekChat(context);

    // 追加 AI 回复
    session.addAssistantMessage(sid, aiText);

    res.json({ success: true, data: { text: aiText, sessionId: sid } });
  } catch (err) {
    console.error('[Text] 处理失败:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
