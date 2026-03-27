
const { Sequelize } = require('sequelize');
require('dotenv').config();
const path = require('path');

// 优先使用 DATABASE_URL，支持 SQLite
if (process.env.DATABASE_URL) {
  const sequelize = new Sequelize(process.env.DATABASE_URL, {
    logging: false,
    define: {
      timestamps: true
    }
  });
  module.exports = sequelize;
} else {
  // 默认 SQLite
  const dbPath = path.join(__dirname, '../../data.sqlite');
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: dbPath,
    logging: false,
    define: {
      timestamps: true
    }
  });
  module.exports = sequelize;
}
