
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  console.log(`[auth] ${req.method} ${req.path} authHeader:`, !!authHeader);
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.log('[auth] No token');
    return res.status(401).json({ error: '未提供认证令牌' });
  }

  const token = authHeader.substring(7);
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('[auth] Decoded userId:', decoded.userId);
    const user = await User.findByPk(decoded.userId);
    
    if (!user || !user.is_active) {
      console.log('[auth] User not found or inactive');
      return res.status(401).json({ error: '用户不存在或已禁用' });
    }
    
    req.user = user;
    console.log('[auth] Authenticated user:', user.username);
    next();
  } catch (error) {
    console.log('[auth] Verify error:', error.message);
    return res.status(401).json({ error: '无效的认证令牌' });
  }
};

const optionalAuthMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.substring(7);
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.userId);
    req.user = (user && user.is_active) ? user : null;
  } catch (error) {
    req.user = null;
  }
  
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: '需要管理员权限' });
  }
  next();
};

module.exports = {
  authMiddleware,
  optionalAuthMiddleware,
  requireAdmin
};
