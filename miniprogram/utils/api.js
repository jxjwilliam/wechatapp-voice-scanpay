const app = getApp();

/**
 * 统一 API 请求工具
 */

function _getHeaders(extra = {}) {
  const headers = { 'Content-Type': 'application/json', ...extra };
  const sessionId = app.getSessionId();
  if (sessionId) {
    headers['X-Session-Id'] = sessionId;
  }
  return headers;
}

function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: app.globalData.serverUrl + url,
      method: options.method || 'GET',
      data: options.data || {},
      header: _getHeaders(options.header),
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          reject(new Error(`请求失败: ${res.statusCode}`));
        }
      },
      fail: reject
    });
  });
}

function uploadFile(url, filePath, name = 'audio', extraHeader = {}) {
  return new Promise((resolve, reject) => {
    const task = wx.uploadFile({
      url: app.globalData.serverUrl + url,
      filePath: filePath,
      name: name,
      header: _getHeaders(extraHeader),
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          resolve(data);
        } catch (e) {
          reject(new Error('解析响应失败'));
        }
      },
      fail: reject
    });
  });
}

module.exports = { request, uploadFile };
