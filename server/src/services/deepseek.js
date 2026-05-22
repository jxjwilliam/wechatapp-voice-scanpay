const axios = require('axios');

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || '';
const DEEPSEEK_BASE_URL = 'https://api.deepseek.com/v1';

const SYSTEM_PROMPT = `你是一个智能语音助手，名字叫"小智"。请遵守以下规则：
1. 用简洁口语化的中文回答，控制在100字以内，适合语音播放。
2. 如果用户问天气，请基于常识和季节给出合理的天气描述。
3. 如果用户需要支付相关帮助，引导他们使用支付功能。
4. 语气友好，像朋友聊天一样自然。`;

/**
 * 调用 DeepSeek API 进行对话
 * @param {string|Array} messages - 单条用户消息 或 完整对话历史（含 system prompt）
 * @returns {Promise<string>} AI 回复文本
 */
async function chat(messages) {
  // 兼容旧调用：传入字符串时转为单轮对话
  if (typeof messages === 'string') {
    messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: messages }
    ];
  }

  const response = await axios.post(
    `${DEEPSEEK_BASE_URL}/chat/completions`,
    {
      model: 'deepseek-chat',
      messages,
      temperature: 0.7,
      max_tokens: 500
    },
    {
      timeout: 30000,
      headers: {
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
        'Content-Type': 'application/json'
      }
    }
  );

  const content = response.data.choices[0].message.content;
  const lastUserMessage = [...messages].reverse().find((message) => message.role === 'user');
  console.log('[DeepSeek] User:', lastUserMessage ? lastUserMessage.content : '');
  console.log('[DeepSeek] AI:', content);
  return content;
}

module.exports = { chat };
