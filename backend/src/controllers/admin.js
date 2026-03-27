
const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Skill = require('../models/Skill');
const SkillVersion = require('../models/SkillVersion');
const AuditLog = require('../models/AuditLog');

/**
 * 获取待审核列表
 */
async function getPending(req, res) {
  try {
    const pendingVersions = await SkillVersion.findAll({
      where: { status: 'pending', requires_approval: true },
      include: [
        {
          association: 'skill',
          include: [
            { association: 'author', attributes: ['id', 'username'] }
          ]
        }
      ],
      order: [['created_at', 'DESC']]
    });

    res.json({ versions: pendingVersions });
  } catch (error) {
    console.error('Get pending error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 通过审核
 */
async function approveVersion(req, res) {
  try {
    const { versionId } = req.params;
    const user = req.user;

    const version = await SkillVersion.findByPk(versionId);
    if (!version) {
      return res.status(404).json({ error: '版本不存在' });
    }

    const skill = await Skill.findByPk(version.skill_id);
    if (!skill) {
      return res.status(404).json({ error: 'Skill 不存在' });
    }

    await version.update({ status: 'approved' });

    // 更新 Skill 状态
    await skill.update({ 
      status: 'approved', 
      current_version: version.version 
    });

    // 如果还没提交到 Git，现在审核通过了，移动源码并提交 Git
    const ARCHIVE_PATH = process.env.ARCHIVE_PATH || 'D:/skillhub/archives';
    const GIT_LOCAL_PATH = process.env.GIT_LOCAL_PATH || 'D:/skillhub/repo/skills';
    const TEMP_PATH = process.env.TEMP_PATH || 'D:/skillhub/temp';

    // 需要解压归档 zip 到临时目录，再复制到 Git 目录
    const archiveZipPath = path.join(ARCHIVE_PATH, skill.name, `${skill.name}-${version.version}.zip`);
    const GIT_SKILLS_SUBDIR = process.env.GIT_SKILLS_SUBDIR || '';
    
    if (fs.existsSync(archiveZipPath)) {
      // 创建临时目录
      const tempExtractDir = path.join(TEMP_PATH, `approve-${Date.now()}-${Math.random().toString(36).substr(2)}`);
      fs.mkdirSync(tempExtractDir, { recursive: true });

      // 解压 zip - 使用 adm-zip，和上传流程保持一致
      const AdmZip = require('adm-zip');
      const zip = new AdmZip(archiveZipPath);
      zip.extractAllTo(tempExtractDir, true);

      // 找到 skill 源码目录（解压后一般是顶层目录包含 skill 内容）
      // 假设 zip 解压后根目录就是 skill 源码
      let targetSkillDir;
      if (GIT_SKILLS_SUBDIR) {
        targetSkillDir = path.join(GIT_LOCAL_PATH, GIT_SKILLS_SUBDIR, skill.name);
      } else {
        targetSkillDir = path.join(GIT_LOCAL_PATH, skill.name);
      }
      
      // 如果目录已存在，先清空
      if (fs.existsSync(targetSkillDir)) {
        fs.rmSync(targetSkillDir, { recursive: true, force: true });
      }
      fs.mkdirSync(targetSkillDir, { recursive: true });

      // 复制解压后的所有文件到 Git 目录
      // 检查解压后是否有一层子目录（很多zip会自动包一层）
      const entries = fs.readdirSync(tempExtractDir);
      let sourceDir = tempExtractDir;
      if (entries.length === 1 && fs.statSync(path.join(tempExtractDir, entries[0])).isDirectory()) {
        sourceDir = path.join(tempExtractDir, entries[0]);
      }
      
      copyDir(sourceDir, targetSkillDir);

      // Git 提交
      let gitResult = null;
      let gitError = null;
      try {
        const { commitSourceCode } = require('../services/gitService');
        gitResult = await commitSourceCode(skill.name, version.version, user.username);
        console.log(`[approve] Git 提交成功: ${skill.name} v${version.version}`);
        // 更新版本的 git commit hash
        await version.update({ 
          git_commit_hash: gitResult.commitHash,
          git_commit_message: gitResult.commitMessage
        });
      } catch (err) {
        console.error('[approve] Git 提交警告:', err.message);
        // Git 提交失败不影响审核通过
        gitError = err.message;
      }

      // 清理临时目录
      fs.rmSync(tempExtractDir, { recursive: true, force: true });
    }

    // 记录审计日志
    await AuditLog.create({
      user_id: user.id,
      action: 'approve',
      entity_type: 'skill_version',
      entity_id: versionId,
      ip_address: req.ip || req.connection.remoteAddress
    });

    const response = {
      message: '审核通过，已发布',
      git_warning: gitError || null
    };

    res.json(response);
  } catch (error) {
    console.error('Approve error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 递归复制目录
 */
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * 拒绝审核
 */
async function rejectVersion(req, res) {
  try {
    const { versionId } = req.params;
    const { reason } = req.body;
    const user = req.user;

    const version = await SkillVersion.findByPk(versionId);
    if (!version) {
      return res.status(404).json({ error: '版本不存在' });
    }

    await version.update({ status: 'rejected' });

    // 更新 Skill 的拒绝原因
    await Skill.update(
      { rejection_reason: reason || '未通过审核' },
      { where: { id: version.skill_id } }
    );

    // 记录审计日志
    await AuditLog.create({
      user_id: user.id,
      action: 'reject',
      entity_type: 'skill_version',
      entity_id: versionId,
      details: { reason },
      ip_address: req.ip || req.connection.remoteAddress
    });

    res.json({ message: '已拒绝' });
  } catch (error) {
    console.error('Reject error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 获取用户列表
 */
async function listUsers(req, res) {
  try {
    const users = await User.findAll({
      order: [['created_at', 'DESC']],
      attributes: ['id', 'username', 'email', 'role', 'is_active', 'created_at']
    });

    res.json({ users });
  } catch (error) {
    console.error('List users error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 修改用户角色
 */
async function updateUserRole(req, res) {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const adminUser = req.user;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    await user.update({ role });

    // 记录审计日志
    await AuditLog.create({
      user_id: adminUser.id,
      action: 'update_role',
      entity_type: 'user',
      entity_id: id,
      details: { role },
      ip_address: req.ip || req.connection.remoteAddress
    });

    res.json({ message: '角色更新成功' });
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

module.exports = {
  getPending,
  approveVersion,
  rejectVersion,
  listUsers,
  updateUserRole
};
