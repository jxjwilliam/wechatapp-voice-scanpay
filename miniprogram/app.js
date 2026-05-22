// AI语音助手 - 微信小程序
App({
  onLaunch() {
    console.log('[App] AI语音助手启动');

    // 获取系统信息（lib 3.x 新 API，替代已废弃的 getSystemInfoSync）
    try {
      const deviceInfo = wx.getDeviceInfo();
      const windowInfo = wx.getWindowInfo();
      const appBaseInfo = wx.getAppBaseInfo();
      this.globalData.systemInfo = {
        ...deviceInfo,
        ...windowInfo,
        ...appBaseInfo
      };
    } catch (e) {
      // 兼容旧版基础库，降级为老 API
      this.globalData.systemInfo = wx.getSystemInfoSync();
    }
  },

  globalData: {
    // 后端服务地址（开发时改为你的本机IP）
    serverUrl: 'http://localhost:3000',
    // 全局会话ID（持久化存储，支持多轮对话）
    sessionId: ''
  },

  /**
   * 设置会话 ID 并持久化到本地存储
   */
  setSessionId(id) {
    if (id) {
      this.globalData.sessionId = id;
      wx.setStorageSync('sessionId', id);
    }
  },

  /**
   * 获取会话 ID（优先从内存，其次本地存储）
   */
  getSessionId() {
    if (this.globalData.sessionId) {
      return this.globalData.sessionId;
    }
    const stored = wx.getStorageSync('sessionId');
    if (stored) {
      this.globalData.sessionId = stored;
    }
    return stored || '';
  }
});
