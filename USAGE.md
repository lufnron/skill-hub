# SkillHub - 使用指南

## 简介

SkillHub 是一个基于 Node.js + React + MySQL + Git 的技能共享平台，用于方便地分享、管理和下载 Claude/OpenClaw 技能包。

## 用户使用

### 注册登录
- 首次访问需要注册账号，填写用户名、邮箱、密码
- 注册后直接登录使用

### 上传技能

1. **准备技能包**，必须包含：
   - 技能根目录下有 `SKILL.md` 文件
   - `SKILL.md` 开头包含 YAML frontmatter，定义 name、description、version 等信息

   示例 `SKILL.md`:
   ```markdown
   ---
   name: feishu-file-send
   description: 使用飞书API发送本地文件给指定飞书用户
   version: 1.0.0
   ---

   # 飞书文件发送技能
   ...
   ```

2. **打包上传**
   - 压缩打包你的技能文件夹为 zip 文件
   - 点击"上传技能"，选择文件上传
   - 系统会自动：
     - 验证技能结构
     - 安全扫描检测敏感信息
     - 解析元数据
     - 如果需要审核，提交后进入待审核状态
     - 如果不需要审核，直接发布

### 浏览下载
- 首页可以按分类浏览，点击分类卡片跳转到技能列表
- 技能列表页可以按关键词搜索、按分类筛选、按排序方式排序
- 点击技能卡片进入详情页
- 点击下载按钮即可下载技能压缩包

### 管理我的技能
- 进入"我的技能"可以看到自己上传的所有技能
- 可以编辑技能信息
- 可以下架技能（下架后会删除 Git 中的源码，保留压缩包仍可下载）
- 下架后可以重新上传同名技能，自动恢复

## 管理员操作

### 审核技能
- 管理员登录后可以看到"审核"菜单
- 待审核列表显示所有需要审核的技能
- 点击通过后，系统自动：
  - 解压源码
  - 提交到 Git 仓库
  - 推送到远程
  - 标记为已发布

### 用户管理
- 可以查看所有用户
- 可以修改用户角色（普通用户/管理员）

## 配置说明

### Git 配置

| 环境变量 | 说明 | 示例 |
|----------|------|------|
| `GIT_REMOTE_URL` | Git 远程仓库地址 | `http://192.168.0.200/SKILL/epoint-skill-hub.git` |
| `GIT_LOCAL_PATH` | 本地克隆仓库路径 | `D:\skillhub\repo\epoint-skill-hub` |
| `GIT_SKILLS_SUBDIR` | 技能存放子目录 | `skills`（留空则放在仓库根目录） |
| `GIT_USER_NAME` | Git 用户名 | `skillhub-bot` |
| `GIT_USER_EMAIL` | Git 邮箱 | `skillhub@localhost` |

### 存储配置

| 环境变量 | 说明 |
|----------|------|
| `ARCHIVE_PATH` | 上传的压缩包归档存放路径 |
| `TEMP_PATH` | 临时文件目录 |

## 常见问题

### Q1: Git 推送报错 `pathspec 'skills/xxx/' did not match any files`

**原因：** 技能已经下架删除了，但 Git 本地还记录了删除操作，找不到文件。

**解决：**
```bash
cd 你的本地仓库目录
git rm --cached -r skills/技能名称
git commit -m "Remove missing path"
git push
```

### Q2: Git 报错 `Automatic merge failed; fix conflicts and then commit the result` + `Unable to write index`

**原因：** 本地和远程分支 diverge，有冲突，而且可能留下了锁文件。

**解决：**
```bash
cd 你的本地仓库目录
# 删除锁文件
Remove-Item .git\index.lock
# 终止合并
git merge --abort
# 添加所有变更
git add .
git commit -m "Sync changes"
# 拉取合并
git pull origin main --rebase
# 推送
git push
```

### Q3: 从首页点击分类跳转到列表页，分类框显示数字

**原因：** URL 参数是字符串类型，Select 组件需要数字类型，匹配不上就显示原始值。

**解决：** 此 bug 已修复，更新代码重新编译即可。

### Q4: 点击下载跳转 404

**原因：** 下载链接缺少 `/api` 前缀。

**解决：** 此 bug 已修复，更新代码重新编译即可。

### Q5: `npm : 无法加载文件 ... 因为在此系统上禁止运行脚本`

**原因：** Windows PowerShell 默认执行策略限制。

**解决：**
```powershell
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
```
输入 Y 确认即可。

### Q6: 技能上传后，Git 中技能放在根目录而不是 skills 文件夹

**解决：** 在 `backend/.env` 中添加配置：
```env
GIT_SKILLS_SUBDIR=skills
```
重启后端即可。

### Q7: 如何添加分类？

分类目前需要在数据库中手动添加：
```sql
INSERT INTO categories (name, sort) VALUES ('开发工具', 1);
INSERT INTO categories (name, sort) VALUES ('数据处理', 2);
INSERT INTO categories (name, sort) VALUES ('文档生成', 3);
INSERT INTO categories (name, sort) VALUES ('测试调试', 4);
INSERT INTO categories (name, sort) VALUES ('办公自动化', 5);
INSERT INTO categories (name, sort) VALUES ('AI 辅助', 6);
INSERT INTO categories (name, sort) VALUES ('其他', 7);
```

## Git 目录结构示例

配置 `GIT_SKILLS_SUBDIR=skills` 后，远程技能仓库结构：
```
epoint-skill-hub/
├── .git/
├── README.md
└── skills/
    ├── feishu-file-send/
    │   ├── SKILL.md
    │   └── scripts/
    │       └── send_file.py
    ├── issue-overdue-analytics/
    │   └── ...
    └── ...
```

## 更新项目

服务器上更新代码：
```bash
cd 你的项目目录
git pull
cd frontend
npm run build
cd ../backend
pm2 restart skillhub-backend
```

## 许可证

MIT
