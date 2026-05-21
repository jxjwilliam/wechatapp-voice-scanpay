// 首页
Page({
  data: {},

  // 跳转到语音对话页
  goToChat() {
    wx.switchTab({ url: '/pages/chat/chat' });
  },

  // 跳转到支付页
  goToPay() {
    wx.switchTab({ url: '/pages/pay/pay' });
  }
});
