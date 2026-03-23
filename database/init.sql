-- ==============================================================
-- 部门 SkillHub 数据库初始化脚本
-- 基于 Anthropic Claude Skill 标准设计
-- ==============================================================

-- 创建数据库
CREATE DATABASE IF NOT EXISTS skillhub DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE skillhub;

-- ==============================================================
-- 1. 用户表
-- ==============================================================
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  `avatar` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================
-- 2. 技能分类表
-- ==============================================================
DROP TABLE IF EXISTS `categories`;
CREATE TABLE `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(50) NOT NULL UNIQUE,
  `description` TEXT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================
-- 3. 技能表
-- ==============================================================
DROP TABLE IF EXISTS `skills`;
CREATE TABLE `skills` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL UNIQUE COMMENT 'Skill 名称 (小写hyphen-case)',
  `display_name` VARCHAR(100) NOT NULL COMMENT '显示名称',
  `description` TEXT NULL COMMENT '描述',
  `category_id` INT UNSIGNED NULL,
  `author_id` INT UNSIGNED NOT NULL,
  `tags` VARCHAR(255) NULL COMMENT '标签，逗号分隔',
  `status` ENUM('pending', 'approved', 'rejected', 'unpublished') NOT NULL DEFAULT 'pending',
  `current_version` VARCHAR(20) NULL COMMENT '当前版本号',
  `download_count` INT NOT NULL DEFAULT 0,
  `star_count` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `rejection_reason` TEXT NULL,
  FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================
-- 4. 技能版本表
-- ==============================================================
DROP TABLE IF EXISTS `skill_versions`;
CREATE TABLE `skill_versions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `skill_id` INT UNSIGNED NOT NULL,
  `version` VARCHAR(20) NOT NULL COMMENT '语义化版本号',
  `changelog` TEXT NULL COMMENT '更新日志',
  `file_path` VARCHAR(255) NOT NULL COMMENT '压缩包文件路径',
  `file_size` INT NOT NULL COMMENT '文件大小(字节)',
  `checksum` VARCHAR(64) NOT NULL COMMENT 'SHA256校验和',
  `git_commit_hash` VARCHAR(40) NULL COMMENT 'Git提交哈希',
  `git_commit_message` TEXT NULL COMMENT 'Git提交信息',
  `requires_approval` BOOLEAN NOT NULL DEFAULT TRUE,
  `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `is_default` BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (`skill_id`) REFERENCES `skills`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================
-- 5. 技能收藏表
-- ==============================================================
DROP TABLE IF EXISTS `skill_stars`;
CREATE TABLE `skill_stars` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `skill_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_user_skill` (`user_id`, `skill_id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`skill_id`) REFERENCES `skills`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================
-- 6. 审计日志表
-- ==============================================================
DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE `audit_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NULL,
  `action` VARCHAR(50) NOT NULL,
  `entity_type` VARCHAR(50) NOT NULL,
  `entity_id` INT NULL,
  `details` JSON NULL,
  `ip_address` VARCHAR(45) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================
-- 插入初始数据
-- ==============================================================

-- 插入默认分类
INSERT INTO `categories` (`name`, `description`, `sort_order`) VALUES
('开发工具', '开发辅助类技能', 1),
('数据处理', '数据分析和处理技能', 2),
('文档生成', '文档编写和生成技能', 3),
('测试调试', '测试和调试技能', 4),
('其他', '其他类型技能', 99);

-- 创建默认管理员账号 (密码: admin123，bcrypt哈希)
-- 注意: 生产环境请修改密码
INSERT INTO `users` (`username`, `email`, `password_hash`, `role`) VALUES
('admin', 'admin@localhost', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6z2Xy', 'admin');
