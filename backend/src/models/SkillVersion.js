
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Skill = require('./Skill');

const SkillVersion = sequelize.define('SkillVersion', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  version: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: '语义化版本号'
  },
  changelog: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '更新日志'
  },
  file_path: {
    type: DataTypes.STRING(255),
    allowNull: false,
    comment: '压缩包文件路径'
  },
  file_size: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '文件大小(字节)'
  },
  checksum: {
    type: DataTypes.STRING(64),
    allowNull: false,
    comment: 'SHA256校验和'
  },
  git_commit_hash: {
    type: DataTypes.STRING(40),
    allowNull: true,
    comment: 'Git提交哈希'
  },
  git_commit_message: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Git提交信息'
  },
  requires_approval: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected'),
    allowNull: false,
    defaultValue: 'pending'
  },
  is_default: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  tableName: 'skill_versions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

SkillVersion.belongsTo(Skill, {
  foreignKey: 'skill_id',
  as: 'skill',
  onDelete: 'CASCADE'
});

module.exports = SkillVersion;
