
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Skill = require('./Skill');

const SkillStar = sequelize.define('SkillStar', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  }
}, {
  tableName: 'skill_stars',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

SkillStar.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
  onDelete: 'CASCADE'
});

SkillStar.belongsTo(Skill, {
  foreignKey: 'skill_id',
  as: 'skill',
  onDelete: 'CASCADE'
});

module.exports = SkillStar;
