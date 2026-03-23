
-- 只插入初始数据，跳过建表
USE skillhub;

-- ==============================================================
-- 插入初始数据
-- ==============================================================

-- 插入默认分类
INSERT IGNORE INTO `categories` (`name`, `description`, `sort_order`) VALUES
('开发工具', '开发辅助类技能', 1),
('数据处理', '数据分析和处理技能', 2),
('文档生成', '文档编写和生成技能', 3),
('测试调试', '测试和调试技能', 4),
('其他', '其他类型技能', 99);

-- 创建默认管理员账号 (密码: admin123，bcrypt哈希)
INSERT IGNORE INTO `users` (`username`, `email`, `password_hash`, `role`) VALUES
('admin', 'admin@localhost', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6z2Xy', 'admin');
