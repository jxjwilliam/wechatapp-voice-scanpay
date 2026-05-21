const express = require('express');
const router = express.Router();

/**
 * POST /api/pay
 * 模拟微信扫码支付
 * 
 * 请求体:
 *   qrContent  - 扫码得到的二维码内容
 *   amount     - 支付金额（元）
 *   password   - 6位支付密码（demo中任意6位数字即可）
 */
router.post('/', (req, res) => {
  const { qrContent, amount, password } = req.body;

  // 参数校验
  if (!qrContent) {
    return res.json({ success: false, message: '请先扫描二维码' });
  }

  const payAmount = parseFloat(amount);
  if (isNaN(payAmount) || payAmount <= 0) {
    return res.json({ success: false, message: '请输入有效金额' });
  }

  if (!password || !/^\d{6}$/.test(password)) {
    return res.json({ success: false, message: '请输入6位支付密码' });
  }

  // 模拟支付处理（demo：任何密码都通过）
  const orderId = 'PAY' + Date.now();

  console.log('[Payment] 支付成功:', {
    orderId,
    amount: payAmount,
    qrContent
  });

  res.json({
    success: true,
    data: {
      orderId,
      amount: payAmount.toFixed(2),
      qrContent,
      time: new Date().toISOString(),
      message: '支付成功'
    }
  });
});

/**
 * GET /api/pay/orders
 * 模拟获取订单列表
 */
router.get('/orders', (req, res) => {
  // Demo: 返回空订单列表
  res.json({
    success: true,
    data: {
      orders: [],
      total: 0
    }
  });
});

module.exports = router;
