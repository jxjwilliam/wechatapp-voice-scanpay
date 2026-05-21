const app = getApp();
const { request } = require('../../utils/api');

Page({
  data: {
    qrContent: '',          // 扫码内容
    amount: '',             // 支付金额
    showPasswordModal: false, // 密码弹窗
    password: '',           // 6位密码
    payResult: '',          // '' | 'success' | 'fail'
    payData: null,          // 支付结果数据
    orderHistory: []        // 订单历史
  },

  onLoad() {
    this._loadOrders();
  },

  // ========== 扫码 ==========

  scanCode() {
    wx.scanCode({
      onlyFromCamera: true,
      scanType: ['qrCode', 'barCode'],
      success: (res) => {
        console.log('[Pay] 扫码结果:', res);
        this.setData({ 
          qrContent: res.result,
          payResult: '',
          payData: null 
        });
        
        wx.showToast({ title: '扫码成功', icon: 'success' });
      },
      fail: (err) => {
        console.log('[Pay] 扫码取消:', err);
      }
    });
  },

  // ========== 金额输入 ==========

  onAmountInput(e) {
    let value = e.detail.value;
    // 限制两位小数
    if (value.includes('.')) {
      const parts = value.split('.');
      if (parts[1] && parts[1].length > 2) {
        value = parts[0] + '.' + parts[1].slice(0, 2);
      }
    }
    this.setData({ amount: value });
  },

  // ========== 密码弹窗 ==========

  openPasswordModal() {
    const amount = parseFloat(this.data.amount);
    if (!this.data.qrContent) {
      wx.showToast({ title: '请先扫描二维码', icon: 'none' });
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      wx.showToast({ title: '请输入有效金额', icon: 'none' });
      return;
    }
    this.setData({ showPasswordModal: true, password: '' });
  },

  closePasswordModal() {
    this.setData({ showPasswordModal: false, password: '' });
  },

  onPasswordInput(e) {
    let password = e.detail.value.replace(/[^\d]/g, '');
    if (password.length > 6) {
      password = password.slice(0, 6);
    }
    this.setData({ password });

    // 输入满 6 位自动提交
    if (password.length === 6) {
      setTimeout(() => this.confirmPay(), 300);
    }
  },

  // ========== 支付确认 ==========

  async confirmPay() {
    const { qrContent, amount, password } = this.data;

    if (password.length < 6) {
      wx.showToast({ title: '请输入6位支付密码', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '支付中...' });
    this.setData({ showPasswordModal: false });

    try {
      const result = await request('/api/pay', {
        method: 'POST',
        data: {
          qrContent,
          amount: parseFloat(amount),
          password
        }
      });

      if (result.success) {
        this.setData({
          payResult: 'success',
          payData: result.data,
          password: ''
        });
        // 刷新订单列表
        this._loadOrders();
      } else {
        this.setData({
          payResult: 'fail',
          payData: { message: result.message },
          password: ''
        });
      }
    } catch (err) {
      this.setData({
        payResult: 'fail',
        payData: { message: '网络异常，支付失败' },
        password: ''
      });
    }

    wx.hideLoading();
  },

  // ========== 订单历史 ==========

  async _loadOrders() {
    try {
      const result = await request('/api/pay/orders');
      if (result.success) {
        this.setData({ orderHistory: result.data.orders });
      }
    } catch (err) {
      // 静默失败
    }
  },

  // 重置支付
  resetPay() {
    this.setData({
      qrContent: '',
      amount: '',
      payResult: '',
      payData: null,
      password: ''
    });
  }
});
