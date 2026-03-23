
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Category = require('./Category');

const Skill = sequelize.define('Skill', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    comment: 'Skill 名称 (小写hyphen-case)'
  },
  display_name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  tags: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '标签，逗号分隔'
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected', 'unpublished'),
    allowNull: false,
    defaultValue: 'pending'
  },
  current_version: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  download_count: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  star_count: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  rejection_reason: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'skills',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

Skill.belongsTo(User, {
  foreignKey: 'author_id',
  as: 'author',
  onDelete: 'CASCADE'
});

Skill.belongsTo(Category, {
  foreignKey: 'category_id',
  as: 'category',
  onDelete: 'SET NULL'
});

module.exports = Skill;
