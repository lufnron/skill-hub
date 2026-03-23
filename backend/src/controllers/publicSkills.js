
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const { Op } = require('sequelize');
const Skill = require('../models/Skill');
const SkillVersion = require('../models/SkillVersion');
const Category = require('../models/Category');

const GIT_LOCAL_PATH = process.env.GIT_LOCAL_PATH || 'D:/skillhub/repo/skills';

/**
 * 获取分类列表
 */
async function getCategories(req, res) {
  try {
    const categories = await Category.findAll({
      order: [['sort_order', 'ASC']]
    });
    res.json({ categories });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 搜索 Skill 列表
 */
async function searchSkills(req, res) {
  try {
    const { keyword, category, sort = 'updated' } = req.query;
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 20;
    const offset = (page - 1) * pageSize;

    // 构建查询条件
    const where = { status: 'approved' };
    
    if (keyword) {
      where[Op.or] = [
        { name: { [Op.like]: `%${keyword}%` } },
        { display_name: { [Op.like]: `%${keyword}%` } },
        { description: { [Op.like]: `%${keyword}%` } },
        { tags: { [Op.like]: `%${keyword}%` } }
      ];
    }
    
    if (category) {
      where.category_id = parseInt(category);
    }

    // 排序
    let order;
    switch (sort) {
      case 'download':
        order = [['download_count', 'DESC']];
        break;
      case 'created':
        order = [['created_at', 'DESC']];
        break;
      default:
        order = [['updated_at', 'DESC']];
    }

    const { count, rows } = await Skill.findAndCountAll({
      where,
      order,
      limit: pageSize,
      offset,
      include: [
        { association: 'author', attributes: ['id', 'username'] },
        { association: 'category', attributes: ['id', 'name'] }
      ]
    });

    res.json({
      total: count,
      page,
      pageSize,
      skills: rows
    });
  } catch (error) {
    console.error('Search skills error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 获取 Skill 详情
 */
async function getSkillDetail(req, res) {
  try {
    const { id } = req.params;
    const skill = await Skill.findByPk(id, {
      include: [
        { association: 'author', attributes: ['id', 'username'] },
        { association: 'category', attributes: ['id', 'name'] }
      ]
    });

    if (!skill) {
      return res.status(404).json({ error: 'Skill 不存在' });
    }

    // 获取版本列表
    const versions = await SkillVersion.findAll({
      where: { skill_id: id, status: 'approved' },
      order: [['created_at', 'DESC']]
    });

    res.json({
      skill,
      versions
    });
  } catch (error) {
    console.error('Get skill detail error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 获取版本列表
 */
async function getVersions(req, res) {
  try {
    const { id } = req.params;
    const versions = await SkillVersion.findAll({
      where: { skill_id: id },
      order: [['created_at', 'DESC']]
    });
    res.json({ versions });
  } catch (error) {
    console.error('Get versions error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

/**
 * 下载 Skill - 将源代码目录打包成 zip 下载
 */
async function downloadSkill(req, res) {
  try {
    const { id } = req.params;
    const versionId = req.query.version;

    const skill = await Skill.findByPk(id);
    if (!skill) {
      return res.status(404).json({ error: 'Skill 不存在' });
    }

    let version;
    if (versionId) {
      version = await SkillVersion.findOne({
        where: { id: versionId, skill_id: id, status: 'approved' }
      });
    } else {
      version = await SkillVersion.findOne({
        where: { skill_id: id, status: 'approved', is_default: true },
        order: [['created_at', 'DESC']]
      });
    }

    if (!version) {
      return res.status(404).json({ error: '版本不存在或未通过审核' });
    }

    const ARCHIVE_PATH = process.env.ARCHIVE_PATH || 'D:/skillhub/archives';
    // 原始归档 zip 路径：archives/<skill.name>/<skill.name>-<version>.zip
    const archiveZipPath = path.join(ARCHIVE_PATH, skill.name, `${skill.name}-${version.version}.zip`);
    
    // 如果归档文件存在，直接下载原始 zip（不管是否下架，都能下载）
    if (fs.existsSync(archiveZipPath)) {
      // 增加下载计数
      await skill.increment('download_count');
      
      const fileName = `${skill.name}-${version.version}.zip`;
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Type', 'application/zip');
      
      return fs.createReadStream(archiveZipPath).pipe(res);
    }

    // 归档文件不存在，尝试从 Git 源代码打包下载（需要 Git 目录存在）
    const sourceDir = path.join(GIT_LOCAL_PATH, skill.name);
    if (!fs.existsSync(sourceDir)) {
      return res.status(404).json({ error: '源代码不存在，原始归档也不存在' });
    }

    // 增加下载计数
    await skill.increment('download_count');

    const fileName = `${skill.name}-${version.version}.zip`;
    
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Type', 'application/zip');

    // 创建 zip 压缩包并流式输出
    const archive = archiver('zip', {
      zlib: { level: 9 }
    });

    archive.on('error', (err) => {
      console.error('Archive error:', err);
      res.status(500).json({ error: '压缩失败' });
    });

    archive.pipe(res);
    archive.directory(sourceDir, skill.name);
    await archive.finalize();
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: '服务器错误' });
  }
}

module.exports = {
  getCategories,
  searchSkills,
  getSkillDetail,
  getVersions,
  downloadSkill
};
