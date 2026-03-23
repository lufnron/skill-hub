# SkillHub - Skill 共享平台

基于 Node.js + React + MySQL/Git 的技能共享平台，支持技能上传、分享、下载、审核管理。

## 功能特性

### 核心功能
- ✅ 技能分享：用户上传技能压缩包，分享给其他人下载
- ✅ 公开访问：首页、技能浏览、技能下载**无需登录即可访问**
- ✅ 用户系统：注册、登录、个人中心"我的技能"
- ✅ 审核机制：新上传技能需要管理员审核后才公开
- ✅ 下架管理：用户/管理员可以下架技能，删除 Git 源码，保留压缩包仍可下载
- ✅ 重新上传：下架后支持同名重新上传，自动恢复状态
- ✅ Git 集成：审核通过后的技能自动提交到 Git 仓库，版本管理

### 权限控制
| 技能状态 | 下载 | 编辑 | 下架 |
|---------|------|------|------|
| 已发布 | ✅ | ✅ | ✅ |
| 待审核 | ✅ | ✅ | ❌ |
| 已下架 | ✅ | ❌ | ❌ |

### Git 工作流
- 待审核：只保存压缩包，不提取源码，不提交 Git
- 审核通过：自动从压缩包提取源码，提交到 Git 并推送到远程
- 下架：自动删除 Git 源码目录，提交删除并推送到远程

## 技术栈

- **后端**：Node.js + Express + Sequelize + MySQL
- **前端**：React + Vite + Ant Design
- **进程管理**：PM2
- **版本管理**：Git

## 一键部署（Windows 服务器）

### 环境要求
- Node.js 18+
- Git
- PM2
- MySQL 5.7+

### 一键部署

1. **克隆项目**
```bash
git clone https://github.com/lufnron/skill-hub.git
cd skill-hub
```

2. **配置 `deploy.bat`**
修改 `deploy.bat` 中的配置：
```batch
set GIT_REMOTE_URL=https://github.com/your-username/skills.git
set GIT_LOCAL_PATH=D:\skillhub\repo\skills
set ARCHIVE_PATH=D:\skillhub\archives
set TEMP_PATH=D:\skillhub\temp
set PORT=3000
```

3. **运行一键部署**
```batch
.\deploy.bat
```

4. **配置数据库**
创建 MySQL 数据库：
```sql
CREATE DATABASE skillhub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

5. **修改环境变量**
编辑 `backend/.env`，填入你的 MySQL 配置：
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your-password
DB_NAME=skillhub
```

6. **启动服务**
```powershell
cd D:\skillhub\skillhub\backend
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## 离线部署（服务器无法联网）

### 准备安装包（在有网的机器上）
1. 下载 Node.js 安装包：`node-v22.17.0-x64.msi`
2. 下载 Git 安装包：`Git-2.47.0.2-64-bit.exe`
3. 生成 PM2 离线包：`npm pack pm2` → 得到 `pm2-6.0.14.tgz`
4. 打包整个项目：`skill-hub.zip`

### 在服务器上安装
1. 双击安装 Node.js 和 Git
2. 安装 PM2：`npm install -g pm2-6.0.14.tgz`
3. 解压项目，运行 `deploy.bat`

## 项目结构

```
skillhub/
├── backend/                # 后端代码
│   ├── src/
│   │   ├── controllers/   # 控制器
│   │   ├── services/      # 服务层（Git 操作等）
│   │   ├── routes/        # 路由（auth/public/private/admin）
│   │   ├── middleware/    # 中间件（认证）
│   │   ├── models/        # 数据模型
│   │   └── config/        # 数据库配置
│   ├── ecosystem.config.js # PM2 配置
│   └── package.json
├── frontend/               # 前端代码
│   ├── src/
│   │   ├── pages/         # 页面组件
│   │   ├── components/    # 通用组件
│   │   └── services/      # API 服务
│   ├── dist/              # 编译后的前端
│   └── package.json
├── deploy.bat             # 一键部署脚本（Windows）
└── README.md
```

## 接口说明

### 公开接口（无需认证）
- `GET /api/public/skills` - 获取技能列表
- `GET /api/public/skills/:id` - 获取技能详情
- `GET /api/public/download/:id` - 下载技能

### 私有接口（需要认证）
- `POST /api/private/upload` - 上传技能
- `GET /api/private/my` - 获取我的技能列表
- `POST /api/private/unpublish/:id` - 下架技能

### 认证接口
- `POST /api/auth/register` - 注册
- `POST /api/auth/login` - 登录
- `GET /api/auth/me` - 获取当前用户信息

### 管理接口（需要管理员权限）
- `GET /api/admin/pending` - 获取待审核列表
- `POST /api/admin/approve/:id` - 审核通过

## 开发

### 本地开发
```bash
# 后端
cd backend
npm install
npm run dev

# 前端
cd frontend
npm install
npm run dev
```

### 编译前端
```bash
cd frontend
npm run build
```

## 更新

服务器上更新只需要：
```bash
git pull
cd frontend
npm run build
pm2 restart skillhub-backend
```

或者离线更新：本地打包覆盖后，执行 `pm2 restart skillhub-backend`

## 许可证

MIT
