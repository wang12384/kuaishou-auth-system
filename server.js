const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

// 初始化数据库和定时任务
const { initDatabase } = require('./database/init');
const { startAllSchedulers } = require('./services/scheduler');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 静态文件服务
app.use(express.static(path.join(__dirname, 'client/dist')));

// 路由
const accountRoutes = require('./routes/accounts');
const videoRoutes = require('./routes/videos');
const messageRoutes = require('./routes/messages');
const { router: authRoutes } = require('./routes/auth');
const settingsRoutes = require('./routes/settings');
const webhookRoutes = require('./routes/webhook');

app.use('/api/accounts', accountRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/webhook', webhookRoutes);

// 简化的快手回调路由
app.get('/callback', (req, res) => {
  const { code, state } = req.query;
  console.log('快手回调接收到:', { code, state });
  
  // 重定向到前端处理
  res.redirect(`/?code=${code}&state=${state}&platform=kuaishou`);
});

// 前端路由处理
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client/dist/index.html'));
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

// 启动服务器
app.listen(PORT, async () => {
  console.log(`服务器运行在端口 ${PORT}`);
  console.log(`访问地址: http://localhost:${PORT}`);
  
  // 初始化数据库
  try {
    await initDatabase();
    console.log('数据库初始化完成');
    
    // 启动定时任务
    startAllSchedulers();
  } catch (error) {
    console.error('初始化失败:', error);
  }
});

module.exports = app;