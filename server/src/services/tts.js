const axios = require('axios');
const { getAccessToken } = require('./baidu-auth');

/**
 * 百度短语音合成 - 将文字转为音频
 * 文档: https://ai.baidu.com/tech/speech/tts
 * 
 * @param {string} text - 要合成的文字
 * @returns {Promise<Buffer>} MP3 音频数据
 */
async function textToSpeech(text) {
  const token = await getAccessToken();

  // 限制文本长度（百度 TTS 限制 1024 字节）
  const trimmedText = text.length > 500 ? text.slice(0, 500) : text;

  const response = await axios.post('https://tsn.baidu.com/text2audio', null, {
    params: {
      tok: token,
      tex: trimmedText,
      cuid: 'weichat-miniprogram',
      ctp: 1,      // 客户端类型: 1=web
      lan: 'zh',    // 语言: zh=中文
      spd: 5,       // 语速: 0-15, 5=中速
      pit: 5,       // 音调: 0-15, 5=中音
      vol: 5,       // 音量: 0-15, 5=中音量
      per: 0,       // 发音人: 0=女声, 1=男声, 3=情感女声, 4=情感男声
      aue: 3        // 音频格式: 3=mp3
    },
    timeout: 15000,
    responseType: 'arraybuffer'
  });

  // 检查返回的是音频还是错误 JSON
  const contentType = response.headers['content-type'];
  if (contentType && contentType.includes('audio')) {
    console.log('[TTS] 合成成功, 文本:', trimmedText.slice(0, 50));
    return Buffer.from(response.data);
  } else {
    // 错误时百度返回 JSON
    const errorText = Buffer.from(response.data).toString('utf-8');
    console.error('[TTS] 合成失败:', errorText);
    throw new Error('语音合成失败');
  }
}

module.exports = { textToSpeech };
