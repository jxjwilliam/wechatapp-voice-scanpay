/**
 * 百度语音 API 工具
 * 用于验证 access_token 获取是否正常
 *
 * 注意：生产环境中 API Key 不应暴露在客户端代码中。
 *       实际语音识别/合成调用通过 Express 后端中转（server/src/services/）。
 *       此文件仅用于本地调试百度 token 获取是否通畅。
 */

const API_KEY = '';     // 填入你的百度 API Key, 如 'aih5z...'
const SECRET_KEY = '';  // 填入你的百度 Secret Key, 如 '5KnqO...'

/**
 * 获取百度 access_token
 * 文档: https://ai.baidu.com/ai-doc/REFERENCE/Ck3dwjhha
 */
function getAccessToken() {
  return new Promise((resolve, reject) => {
    if (!API_KEY || !SECRET_KEY) {
      reject(new Error('请先在 utils/baidu.js 中填入 BAIDU_API_KEY 和 BAIDU_SECRET_KEY'));
      return;
    }

    wx.request({
      url: 'https://aip.baidubce.com/oauth/2.0/token',
      method: 'POST',
      header: { 'Content-Type': 'application/json' },
      data: {
        grant_type: 'client_credentials',
        client_id: API_KEY,
        client_secret: SECRET_KEY
      },
      timeout: 10000,
      success: (res) => {
        if (res.statusCode === 200 && res.data.access_token) {
          console.log('[Baidu] Token 获取成功');
          resolve(res.data.access_token);
        } else {
          const msg = (res.data && res.data.error_description) || '未知错误';
          console.error('[Baidu] Token 获取失败:', msg);
          reject(new Error(msg));
        }
      },
      fail: (err) => {
        console.error('[Baidu] 网络请求失败:', err);
        reject(new Error('百度 API 请求超时，请检查网络'));
      }
    });
  });
}

module.exports = { getAccessToken };
