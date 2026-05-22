require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const chatRoutes = require('./routes/chat');
const paymentRoutes = require('./routes/payment');
const { startCleanup } = require('./services/cleanup');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Routes
app.use('/api/chat', chatRoutes);
app.use('/api/pay', paymentRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 启动定期文件清理
const uploadsDir = path.join(__dirname, '..', 'uploads');
startCleanup(uploadsDir);

// Error handling
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: err.message || '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`🚀 AI语音助手后端已启动: http://localhost:${PORT}`);
  console.log(`   语音对话: POST /api/chat/voice`);
  console.log(`   模拟支付: POST /api/pay`);
});
