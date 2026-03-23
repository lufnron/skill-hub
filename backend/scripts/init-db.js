
const mysql = require('mysql2/promise');
require('dotenv').config();

async function initDatabase() {
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;

  console.log('Connecting to MySQL...');
  
  // 先连接到 MySQL 服务器（不指定数据库）
  const connection = await mysql.createConnection({
    host: DB_HOST || 'localhost',
    port: parseInt(DB_PORT || '3306'),
    user: DB_USER || 'root',
    password: DB_PASSWORD || ''
  });

  console.log('Connected. Creating database...');

  // 创建数据库（如果不存在）
  await connection.execute(`CREATE DATABASE IF NOT EXISTS ${DB_NAME || 'skillhub'} DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  
  console.log(`✓ Database "${DB_NAME}" created or already exists`);

  await connection.end();
  console.log('Done.');
}

initDatabase().catch(error => {
  console.error('✗ Failed to create database:', error.message);
  process.exit(1);
});
