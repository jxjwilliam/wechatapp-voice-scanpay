const axios = require('axios');
const fs = require('fs');
const { getAccessToken } = require('./baidu-auth');

/**
 * 百度短语音识别 - 将音频转为文字
 * 文档: https://ai.baidu.com/tech/speech/asr
 * 
 * @param {string} audioFilePath - 音频文件路径 (pcm格式, 16000Hz, 单声道)
 * @returns {Promise<string>} 识别出的文字
 */
async function speechToText(audioFilePath) {
  const token = await getAccessToken();

  const audioBuffer = fs.readFileSync(audioFilePath);
  const speechBase64 = audioBuffer.toString('base64');

  const response = await axios.post('https://vop.baidu.com/server_api', {
    format: 'pcm',
    rate: 16000,
    channel: 1,
    dev_pid: 1537,
    cuid: 'weichat-miniprogram',
    token: token,
    speech: speechBase64,
    len: audioBuffer.length
  }, { timeout: 15000 });

  const result = response.data;

  if (result.err_no === 0 && result.result && result.result.length > 0) {
    const text = result.result[0];
    console.log('[ASR] 识别结果:', text);
    return text;
  } else {
    const errMsg = result.err_msg || '未知错误';
    console.error('[ASR] 识别失败:', errMsg);
    throw new Error(`语音识别失败: ${errMsg}`);
  }
}

module.exports = { speechToText };
