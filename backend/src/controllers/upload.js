
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { validateSkillStructure } = require('../services/validator/structureValidator');
const { scanSecurity } = require('../services/validator/securityScanner');
const { commitSourceCode } = require('../services/gitService');
const Skill = require('../models/Skill');
const SkillVersion = require('../models/SkillVersion');
const AuditLog = require('../models/AuditLog');
const Category = require('../models/Category');

const ARCHIVE_PATH = process.env.ARCHIVE_PATH || 'D:/skillhub/archives';
const TEMP_PATH = process.env.TEMP_PATH || 'D:/skillhub/temp';
const GIT_LOCAL_PATH = process.env.GIT_LOCAL_PATH || 'D:/skillhub/repo/skills';
const GIT_SKILLS_SUBDIR = process.env.GIT_SKILLS_SUBDIR || '';

/**
 * 上传 Skill
 */
async function uploadSkill(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '未上传文件' });
    }

    const { name: displayName, description, version, categoryId, tags } = req.body;
    const user = req.user;

    // 验证必填字段
    if (!displayName || !version) {
      return res.status(400).json({ error: 'Skill 名称和版本号不能为空' });
    }

    // 版本号格式验证（语义化）
    if (!/^\d+\.\d+\.\d+$/.test(version)) {
      return res.status(400).json({ error: '版本号必须符合语义化格式，如 1.0.0' });
    }

    // 创建临时目录
    const tempExtractDir = path.join(TEMP_PATH, `${Date.now()}-${Math.random().toString(36).substr(2)}`);
    fs.mkdirSync(tempExtractDir, { recursive: true });

    // 1. 结构验证
    const validation = await validateSkillStructure(req.file.path, tempExtractDir);
    if (!validation.valid) {
      // 清理临时目录
      fs.rmSync(tempExtractDir, { recursive: true, force: true });
      return res.status(400).json({
        error: '结构检测不通过',
        errors: validation.errors,
        warnings: validation.warnings
      });
    }

    // 获取从 SKILL.md 解析出的 name
    const skillName = validation.parsed.name;

    // 2. 安全检测
    const securityResult = scanSecurity(validation.parsed.skillDir);
    if (securityResult.result === 'block') {
      fs.rmSync(tempExtractDir, { recursive: true, force: true });
      return res.status(400).json({
        error: '安全检测未通过',
        issues: securityResult.issues
      });
    }

    // 需要人工审核
    const requiresApproval = securityResult.result === 'warn';

    // 3. 计算文件 SHA256
    const fileBuffer = fs.readFileSync(req.file.path);
    const checksum = crypto.createHash('sha256').update(fileBuffer).digest('hex');

    // 4. 归档原始 zip 文件（必须保留，即使待审核也存档）
    const archiveDir = path.join(ARCHIVE_PATH, skillName);
    fs.mkdirSync(archiveDir, { recursive: true });
    const archivePath = path.join(archiveDir, `${skillName}-${version}.zip`);
    fs.copyFileSync(req.file.path, archivePath);

    // 只有不需要审核（直接发布）才移动源码到 Git 仓库
    // 待审核版本审核通过后再提交 Git
    let targetSkillDir = null;
    if (!requiresApproval) {
      // 目标: [skills/]<skillName>/
      if (GIT_SKILLS_SUBDIR) {
        targetSkillDir = path.join(GIT_LOCAL_PATH, GIT_SKILLS_SUBDIR, skillName);
      } else {
        targetSkillDir = path.join(GIT_LOCAL_PATH, skillName);
      }
      
      // 如果目录已存在，先清空旧内容但保留目录
      if (fs.existsSync(targetSkillDir)) {
        fs.rmSync(targetSkillDir, { recursive: true, force: true });
      }
      fs.mkdirSync(targetSkillDir, { recursive: true });

      // 复制解压后的所有文件到目标目录
      copyDir(validation.parsed.skillDir, targetSkillDir);
    }

    // 检查名称唯一性 - 整个平台不能有重名的 skill
    const existingSkill = await Skill.findOne({ where: { name: skillName } });
    if (existingSkill && existingSkill.author_id !== user.id) {
      fs.rmSync(tempExtractDir, { recursive: true, force: true });
      return res.status(400).json({ 
        error: `技能名称 "${skillName}" 已被其他人使用，请更换名称` 
      });
    }

    // 6. Git 提交 - 只有不需要审核（直接发布）才提交
    // 待审核版本审核通过后再提交
    let gitResult = null;
    let gitError = null;
    if (!requiresApproval && targetSkillDir) {
      try {
        gitResult = await commitSourceCode(skillName, version, user.username);
      } catch (err) {
        console.error('Git push warning - commit succeeded but push failed:', err);
        // 本地已经提交成功了，只是 push 失败，仍然继续保存到数据库
        // 从日志中获取最后一个 commit hash
        const git = require('simple-git')(GIT_LOCAL_PATH);
        const log = await git.log({ n: 1 });
        if (log.latest) {
          gitResult = {
            commitHash: log.latest.hash,
            commitMessage: `Add/Update ${skillName} v${version} by ${user.username}`
          };
          gitError = err.message;
        } else {
          // 完全失败了
          fs.rmSync(tempExtractDir, { recursive: true, force: true });
          return res.status(500).json({ error: `Git 提交失败: ${err.message}` });
        }
      }
    }

    // 7. 数据库操作
    let skill = existingSkill;
    let isNewSkill = false;

    if (!skill) {
      // 创建新 Skill
      isNewSkill = true;
      skill = await Skill.create({
        name: skillName,
        display_name: displayName,
        description: description || validation.parsed.description || '',
        category_id: categoryId ? parseInt(categoryId) : null,
        author_id: user.id,
        tags: tags || '',
        current_version: version,
        status: requiresApproval ? 'pending' : 'approved'
      });
    } else {
      // 更新自己的现有 Skill
      // 如果原来是下架/拒绝状态，重新上传后根据安全扫描结果恢复状态
      let newStatus;
      if (requiresApproval) {
        // 需要审核 → pending
        newStatus = 'pending';
      } else {
        // 不需要审核 → approved
        newStatus = 'approved';
      }
      
      await skill.update({
        display_name: displayName,
        description: description || skill.description,
        category_id: categoryId ? parseInt(categoryId) : skill.category_id,
        tags: tags || skill.tags,
        current_version: version,
        status: newStatus
      });
    }

    // 取消之前版本的默认
    await SkillVersion.update(
      { is_default: false },
      { where: { skill_id: skill.id } }
    );

    // 创建新版本记录
    const skillVersion = await SkillVersion.create({
      skill_id: skill.id,
      version,
      changelog: req.body.changelog || '',
      file_path: `skills/${skillName}/`,
      file_size: req.file.size,
      checksum,
      git_commit_hash: gitResult.commitHash,
      git_commit_message: gitResult.commitMessage,
      requires_approval: requiresApproval,
      status: requiresApproval ? 'pending' : 'approved',
      is_default: true
    });

    // 清理临时目录
    fs.rmSync(tempExtractDir, { recursive: true, force: true });

    // 记录审计日志
    await AuditLog.create({
      user_id: user.id,
      action: isNewSkill ? 'upload_new' : 'upload_update',
      entity_type: 'skill',
      entity_id: skill.id,
      details: {
        version,
        git_commit: gitResult.commitHash
      },
      ip_address: req.ip || req.connection.remoteAddress
    });

    const response = {
      message: requiresApproval
        ? '上传成功，等待管理员审核'
        : '上传成功，已自动发布',
      is_new: isNewSkill,
      requires_approval: requiresApproval,
      skill: {
        id: skill.id,
        name: skill.name,
        status: skill.status
      },
      version: {
        id: skillVersion.id,
        version: skillVersion.version,
        git_commit_hash: gitResult.commitHash
      },
      warnings: validation.warnings || [],
      security_issues: securityResult.issues
    };

    if (gitError) {
      response.git_warning = `本地提交成功，但推送到远程失败: ${gitError}`;
      response.message += ' (本地保存成功，请稍后重试推送远程)';
    }

    res.json(response);

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: `服务器错误: ${error.message}` });
  }
}

/**
 * 获取我上传的 Skill
 */
async function getMySkills(req, res) {
  try {
    const user = req.user;
    const skills = await Skill.findAll({
      where: { author_id: user.id },
      order: [['updated_at', 'DESC']],
      include: [
        { association: 'category', attributes: ['id', 'name'] }
      ]
    });

    res.json({ skills });
  } catch (error) {
    console.error('Get my skills error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 修改 Skill 信息
 */
async function updateSkill(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;
    const { display_name, description, category_id, tags } = req.body;

    const skill = await Skill.findOne({ where: { id, author_id: user.id } });
    if (!skill) {
      return res.status(404).json({ error: 'Skill 不存在或无权限' });
    }

    await skill.update({
      display_name: display_name || skill.display_name,
      description: description !== undefined ? description : skill.description,
      category_id: category_id !== undefined && category_id !== null && category_id !== '' 
        ? parseInt(category_id) 
        : null,
      tags: tags !== undefined ? tags : skill.tags
    });

    res.json({ message: '更新成功', skill });
  } catch (error) {
    console.error('Update skill error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 下架 Skill
 * 需求：下架后删除 Git 仓库中的源码，保留服务器本地的压缩包
 */
async function deleteSkill(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;

    const skill = await Skill.findOne({ where: { id } });
    if (!skill) {
      return res.status(404).json({ error: 'Skill 不存在' });
    }

    // 检查权限：作者或管理员可以下架
    if (skill.author_id !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: '无权限下架此 Skill' });
    }

    // 删除 Git 仓库中的源码目录
    let targetSkillDir;
    if (GIT_SKILLS_SUBDIR) {
      targetSkillDir = path.join(GIT_LOCAL_PATH, GIT_SKILLS_SUBDIR, skill.name);
    } else {
      targetSkillDir = path.join(GIT_LOCAL_PATH, skill.name);
    }
    if (fs.existsSync(targetSkillDir)) {
      console.log(`[unpublish] 删除 Git 源码目录: ${targetSkillDir}`);
      fs.rmSync(targetSkillDir, { recursive: true, force: true });
      
      // Git 提交删除
      try {
        const simpleGit = require('simple-git')(GIT_LOCAL_PATH);
        await simpleGit.add('.');
        await simpleGit.commit(`Remove ${skill.name} - unpublished by ${user.username}`);
        // 推送到远程
        try {
          await simpleGit.push();
        } catch (pushErr) {
          console.warn(`[unpublish] Git push warning: ${pushErr.message}. Local delete committed, push to remote failed.`);
        }
        console.log(`[unpublish] Git 提交删除成功: ${skill.name}`);
      } catch (gitErr) {
        console.error(`[unpublish] Git 提交删除警告: ${gitErr.message}`);
        // Git 删除失败不影响下架，继续操作
      }
    } else {
      console.log(`[unpublish] Git 源码目录不存在，跳过删除: ${targetSkillDir}`);
    }

    // 修改状态为下架
    await skill.update({ status: 'unpublished' });

    // 记录审计日志
    await AuditLog.create({
      user_id: user.id,
      action: 'unpublish',
      entity_type: 'skill',
      entity_id: id,
      details: {
        removed_git: true,
        keep_archive: true
      },
      ip_address: req.ip || req.connection.remoteAddress
    });

    res.json({ message: '下架成功，Git 源码已删除，压缩包已保留' });
  } catch (error) {
    console.error('Delete skill error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 收藏/取消收藏
 */
async function toggleStar(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;
    const SkillStar = require('../models/SkillStar');

    const existing = await SkillStar.findOne({
      where: { user_id: user.id, skill_id: id }
    });

    if (existing) {
      await existing.destroy();
      await Skill.decrement('star_count', { where: { id } });
      res.json({ starred: false, message: '取消收藏成功' });
    } else {
      await SkillStar.create({ user_id: user.id, skill_id: id });
      await Skill.increment('star_count', { where: { id } });
      res.json({ starred: true, message: '收藏成功' });
    }
  } catch (error) {
    console.error('Toggle star error:', error);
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
 * 检查技能名称是否已存在
 */
async function checkNameExists(req, res) {
  try {
    const { name } = req.query;
    const Skill = require('../models/Skill');
    const existing = await Skill.findOne({ where: { name } });
    
    if (!existing) {
      return res.json({ exists: false });
    }
    
    // 自己的不算重复
    if (existing.author_id === req.user.id) {
      return res.json({ 
        exists: false, 
        isSelf: true,
        skillId: existing.id
      });
    }
    
    return res.json({ 
      exists: true,
      owner: existing.author?.username || '其他用户'
    });
  } catch (error) {
    console.error('Check name error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 解析 zip 文件，提取 SKILL.md 中的元数据
 */
async function parseSkill(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: '未上传文件' });
    }

    const TEMP_PATH = process.env.TEMP_PATH || 'D:/skillhub/temp';
    const tempExtractDir = path.join(TEMP_PATH, `parse-${Date.now()}-${Math.random().toString(36).substr(2)}`);
    fs.mkdirSync(tempExtractDir, { recursive: true });

    const { parseSkillFromZip } = require('../services/validator/structureValidator');
    const result = await parseSkillFromZip(req.file.path, tempExtractDir);

    // 检查名称是否重复
    if (result.success && result.name) {
      const Skill = require('../models/Skill');
      const existing = await Skill.findOne({ where: { name: result.name } });
      // 只有其他人占用才报错，自己的（包括已下架的）都可以重新上传
      if (existing && existing.author_id !== req.user.id) {
        // 清理临时目录
        fs.rmSync(tempExtractDir, { recursive: true, force: true });
        return res.json({
          success: false,
          error: `技能名称 "${result.name}" 已被其他人使用，请修改 SKILL.md 中的 name 字段后重新上传`
        });
      }
    }

    // 清理临时目录
    fs.rmSync(tempExtractDir, { recursive: true, force: true });

    if (result.success) {
      res.json({
        success: true,
        name: result.name,
        displayName: result.name,
        description: result.description,
        version: result.version,
        frontmatter: result.frontmatter
      });
    } else {
      res.json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    console.error('Parse error:', error);
    res.status(500).json({ success: false, error: `服务器错误: ${error.message}` });
  }
}

module.exports = {
  uploadSkill,
  getMySkills,
  updateSkill,
  deleteSkill,
  toggleStar,
  parseSkill,
  checkNameExists
};
