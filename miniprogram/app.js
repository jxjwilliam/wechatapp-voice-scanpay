// AI语音助手 - 微信小程序
App({
  onLaunch() {
    console.log('[App] AI语音助手启动');
    
    // 获取系统信息
    const systemInfo = wx.getSystemInfoSync();
    this.globalData.systemInfo = systemInfo;
  },

  globalData: {
    // 后端服务地址（开发时改为你的本机IP）
    serverUrl: 'http://localhost:3000',
    // 全局会话ID
    sessionId: ''
  }
});
