
const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const yaml = require('js-yaml');

/**
 * 结构检测结果
 * @typedef {Object} ValidationResult
 * @property {boolean} valid - 是否通过
 * @property {string[]} errors - 错误列表
 * @property {string[]} warnings - 警告列表
 * @property {Object} parsed - 解析出的元数据
 * @property {string} parsed.name - Skill name
 * @property {string} parsed.description - Skill description
 * @property {Object} parsed.frontmatter - 完整 frontmatter 对象
 */

/**
 * 验证 Anthropic Claude Skill 结构
 * @param {string} zipPath - 压缩包路径
 * @param {string} extractDir - 解压目录
 * @returns {Promise<ValidationResult>}
 */
async function validateSkillStructure(zipPath, extractDir) {
  const result = {
    valid: true,
    errors: [],
    warnings: [],
    parsed: null
  };

  // 1. 解压
  try {
    const zip = new AdmZip(zipPath);
    zip.extractAllTo(extractDir, true);
  } catch (error) {
    result.valid = false;
    result.errors.push(`压缩包解压失败: ${error.message}`);
    return result;
  }

  // 2. 查找顶级目录
  let files = fs.readdirSync(extractDir);
  let skillDir = extractDir;
  
  // 如果压缩包里只有一个目录，进入那个目录
  if (files.length === 1 && fs.statSync(path.join(skillDir, files[0])).isDirectory()) {
    skillDir = path.join(skillDir, files[0]);
    files = fs.readdirSync(skillDir);
  }

  // 3. 检查是否存在 SKILL.md
  const skillMdPath = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillMdPath)) {
    result.valid = false;
    result.errors.push('缺少必需文件: SKILL.md');
    return result;
  }

  // 4. 读取并解析 SKILL.md
  let skillMdContent;
  try {
    skillMdContent = fs.readFileSync(skillMdPath, 'utf8');
  } catch (error) {
    result.valid = false;
    result.errors.push(`读取 SKILL.md 失败: ${error.message}`);
    return result;
  }

  // 5. 解析 YAML frontmatter
  const frontmatterResult = parseFrontmatter(skillMdContent);
  if (!frontmatterResult.success) {
    result.valid = false;
    result.errors.push(`YAML frontmatter 解析失败: ${frontmatterResult.error}`);
    return result;
  }

  const frontmatter = frontmatterResult.data;

  // 6. 验证 frontmatter 字段（遵循 Anthropic 官方规范）
  let skillName = null;
  
  if ('name' in frontmatter) {
    skillName = frontmatter.name;
    // 验证命名规范
    const nameRegex = /^[a-z0-9-]+$/;
    if (!nameRegex.test(skillName)) {
      result.valid = false;
      result.errors.push('name 字段不符合规范: 只能包含小写字母、数字、连字符(-)');
    }
    if (skillName.length > 64) {
      result.valid = false;
      result.errors.push('name 长度超过限制: 最大 64 字符');
    }
  } else {
    // 如果 name 不存在，使用目录名称
    skillName = path.basename(skillDir);
    result.warnings.push('SKILL.md 中未定义 name 字段，将使用目录名称');
  }

  if ('description' in frontmatter) {
    const description = frontmatter.description;
    if (!description || typeof description !== 'string' || description.trim().length === 0) {
      result.warnings.push('description 字段为空');
    } else if (description.length > 1024) {
      result.valid = false;
      result.errors.push('description 长度超过限制: 最大 1024 字符');
    }
  } else {
    result.warnings.push('SKILL.md 中未定义 description 字段');
  }

  // 7. 目录结构检查
  const checkResult = checkDirectoryStructure(skillDir);
  result.errors.push(...checkResult.errors);
  result.warnings.push(...checkResult.warnings);

  // 8. 文件大小检查
  const sizeResult = checkFileSizes(skillDir);
  result.errors.push(...sizeResult.errors);

  // 9. 检查是否存在 README.md（Anthropic 不推荐）
  if (fs.existsSync(path.join(skillDir, 'README.md'))) {
    result.warnings.push('检测到根目录存在 README.md，根据 Anthropic 规范，所有内容应该放在 SKILL.md 或 references/ 中');
  }

  // 如果没有错误，标记为通过
  if (result.errors.length === 0) {
    result.valid = true;
  } else {
    result.valid = false;
  }

  result.parsed = {
    name: skillName,
    description: frontmatter.description || '',
    frontmatter: frontmatter,
    skillDir: skillDir
  };

  return result;
}

/**
 * 解析 SKILL.md 的 YAML frontmatter
 */
function parseFrontmatter(content) {
  const lines = content.split('\n');
  let inFrontmatter = false;
  let frontmatterLines = [];
  let bodyStart = 0;

  if (lines[0] && lines[0].trim() === '---') {
    inFrontmatter = true;
    bodyStart = 1;
  } else {
    return { success: false, error: 'SKILL.md 必须以 --- 开头的 YAML frontmatter 开始' };
  }

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === '---') {
      inFrontmatter = false;
      bodyStart = i + 1;
      break;
    }
    frontmatterLines.push(lines[i]);
  }

  if (inFrontmatter) {
    return { success: false, error: 'YAML frontmatter 未闭合，缺少结尾 ---' };
  }

  try {
    const data = yaml.load(frontmatterLines.join('\n')) || {};
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * 检查目录结构，禁止符号链接，清理 .git 和 node_modules
 */
function checkDirectoryStructure(baseDir) {
  const errors = [];
  const warnings = [];

  function check(dir) {
    const entries = fs.readdirSync(dir);
    entries.forEach(entry => {
      const fullPath = path.join(dir, entry);
      const stat = fs.lstatSync(fullPath);

      // 检查符号链接 - 安全考虑禁止
      if (stat.isSymbolicLink()) {
        errors.push(`禁止符号链接: ${path.relative(baseDir, fullPath)}`);
        return;
      }

      // 自动清理 .git
      if (entry === '.git') {
        warnings.push(`发现 .git 目录，上传时会被清理`);
        return;
      }

      // 自动清理 node_modules
      if (entry === 'node_modules') {
        warnings.push(`发现 node_modules 目录，上传时会被清理`);
        return;
      }

      if (stat.isDirectory()) {
        check(fullPath);
      } else {
        // 检查单个文件大小限制 10MB
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (stat.size > maxSize) {
          warnings.push(`文件过大: ${path.relative(baseDir, fullPath)} (${Math.round(stat.size / 1024 / 1024)}MB > 10MB)`);
        }
      }
    });
  }

  check(baseDir);
  return { errors, warnings };
}

/**
 * 检查总大小限制
 */
function checkFileSizes(baseDir) {
  const errors = [];
  let totalSize = 0;
  const maxTotal = 50 * 1024 * 1024; // 50MB

  function calc(dir) {
    const entries = fs.readdirSync(dir);
    entries.forEach(entry => {
      const fullPath = path.join(dir, entry);
      const stat = fs.lstatSync(fullPath);
      if (stat.isFile()) {
        totalSize += stat.size;
      } else if (stat.isDirectory()) {
        calc(fullPath);
      }
    });
  }

  calc(baseDir);

  if (totalSize > maxTotal) {
    errors.push(`Skill 总大小超过限制: ${Math.round(totalSize / 1024 / 1024)}MB > 50MB`);
  }

  return { errors };
}

/**
 * 仅解析 zip 中的 SKILL.md frontmatter，不做完整验证
 */
async function parseSkillFromZip(zipPath, extractDir) {
  // 解压
  const zip = new AdmZip(zipPath);
  zip.extractAllTo(extractDir, true);

  // 查找顶级目录
  let files = fs.readdirSync(extractDir);
  let skillDir = extractDir;
  
  if (files.length === 1 && fs.statSync(path.join(skillDir, files[0])).isDirectory()) {
    skillDir = path.join(skillDir, files[0]);
    files = fs.readdirSync(skillDir);
  }

  const skillMdPath = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillMdPath)) {
    return { success: false, error: '压缩包根目录未找到 SKILL.md 文件' };
  }

  const skillMdContent = fs.readFileSync(skillMdPath, 'utf8');
  const frontmatterResult = parseFrontmatter(skillMdContent);
  if (!frontmatterResult.success) {
    return { success: false, error: frontmatterResult.error };
  }

  const frontmatter = frontmatterResult.data;
  
  return {
    success: true,
    name: frontmatter.name || null,
    description: frontmatter.description || null,
    version: frontmatter.version || '1.0.0',
    frontmatter
  };
}

module.exports = {
  validateSkillStructure,
  parseSkillFromZip
};
