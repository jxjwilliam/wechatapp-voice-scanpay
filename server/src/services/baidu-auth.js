const axios = require('axios');

const BAIDU_API_KEY = process.env.BAIDU_API_KEY || '';
const BAIDU_SECRET_KEY = process.env.BAIDU_SECRET_KEY || '';

let accessToken = null;
let tokenExpiry = 0;

/**
 * 获取百度 API access_token（带缓存）
 */
async function getAccessToken() {
  if (accessToken && Date.now() < tokenExpiry) {
    return accessToken;
  }

  const url = 'https://aip.baidubce.com/oauth/2.0/token';
  const params = {
    grant_type: 'client_credentials',
    client_id: BAIDU_API_KEY,
    client_secret: BAIDU_SECRET_KEY
  };

  const response = await axios.post(url, null, { params, timeout: 10000 });
  accessToken = response.data.access_token;
  // 提前 60 秒过期，避免边界问题
  tokenExpiry = Date.now() + (response.data.expires_in - 60) * 1000;

  console.log('[BaiduAuth] Token refreshed, expires in', response.data.expires_in, 's');
  return accessToken;
}

module.exports = { getAccessToken };
