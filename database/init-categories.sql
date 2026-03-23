
USE skillhub;

-- 插入默认分类
INSERT IGNORE INTO `categories` (`name`, `description`, `sort_order`) VALUES
('开发工具', '开发辅助类技能，帮助提升开发效率', 1),
('数据处理', '数据分析、清洗、转换类技能', 2),
('文档生成', '文档编写、生成、格式化技能', 3),
('测试调试', '软件测试、调试、问题定位技能', 4),
('办公自动化', '办公流程自动化技能', 5),
('AI 辅助', 'AI 提示词、模型调用相关技能', 6),
('其他', '其他类型技能', 99);

SELECT * FROM categories;
