
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');

// 路由
const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const privateRoutes = require('./routes/private');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 信任代理获取真实 IP
app.set('trust proxy', true);

// 托管前端静态文件
const path = require('path');
// 前端 dist 目录相对于后端目录的路径
// backend/src/app.js → ../../frontend/dist
const frontendDist = path.join(__dirname, '../../frontend/dist');
console.log(`[static] Serving frontend from: ${frontendDist}`);
app.use(express.static(frontendDist));

// 路由 - 精准匹配，每个路由组分别挂载
app.use('/api/auth', authRoutes);                     // 认证相关（公开）
app.use('/api/public', publicRoutes);                 // 公开接口（浏览技能、详情、下载不需要登录）
app.use('/api/private', privateRoutes);               // 私有接口（上传、我的技能等需要登录）
app.use('/api/admin', adminRoutes);                   // 管理后台接口（需要管理员权限）

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'SkillHub API is running' });
});

// 所有非 API 请求返回 index.html（支持前端路由）
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api/')) {
    res.sendFile(path.join(frontendDist, 'index.html'));
  }
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

// 全局错误处理
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

// 同步数据库模型（自动创建表，如果不存在）
async function start() {
  try {
    await sequelize.authenticate();
    console.log('✓ Database connection established');
    
    // 只创建不存在的表，不修改已有表结构（避免索引过多错误）
    await sequelize.sync();
    console.log('✓ Database models synchronized');
    
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`✓ Server running on http://localhost:${PORT}`);
      console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
    });
    
    server.on('error', (error) => {
      console.error('✗ Server error:', error.message);
      console.error(error.stack);
      process.exit(1);
    });
  } catch (error) {
    console.error('✗ Startup failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

start();
