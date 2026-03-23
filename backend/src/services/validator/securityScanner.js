
const fs = require('fs');
const path = require('path');

/**
 * 安全检测结果
 * @typedef {Object} SecurityResult
 * @property {'pass' | 'warn' | 'block'} result - 检测结果
 * @property {string[]} issues - 发现的问题列表
 */

// 危险命令模式
const DANGEROUS_PATTERNS = [
  /rm\s+-\s*rf/,
  /rmdir\/s/,
  /format\s+[A-Za-z]:/,
  /mkfs/,
  /:(){:|:&amp;};/, // fork bomb
  /&\gt;&amp;\s*\/dev\/null/,
  /wget\|curl.*\|.*(bash|sh|python)/,
  /curl.*\|.*(bash|sh)/,
  /eval\(.*base64.*decode/,
  /process\.env\..*key.*=.*["']?[A-Za-z0-9/_\+=-]{30,}/, // 泄露 API Key
  /fs\.writeFile.*\/etc\/passwd/,
  /child_process\.exec/,
  /require\(['"]child_process['"]\).*exec/
];

// 敏感信息模式
const SENSITIVE_PATTERNS = [
  /api[_-]key["']?\s*[:=]\s*["']?[A-Za-z0-9/_\+=-]{20,}/gi,
  /secret[_-]key["']?\s*[:=]\s*["']?[A-Za-z0-9/_\+=-]{20,}/gi,
  /access[_-]token["']?\s*[:=]\s*["']?[A-Za-z0-9/_\+=-]{20,}/gi,
  /password["']?\s*[:=]\s*["']?[^\s"']{6,}/gi,
  /mysql:\/\/.*:.+@/,
  /postgres:\/\/.*:.+@/,
  /mongodb:\/\/.*:.+@/,
  /\b(?:\d{1,3}\.){3}\d{1,3}\b/g // IP地址
];

// 禁止的文件扩展名
const DISALLOWED_EXTENSIONS = new Set([
  '.exe', '.dll', '.sys', '.com', '.pif',
  '.vbs', '.msi', '.bat', '.cmd',
  '.ps1', '.psm1'
]);

// 需要人工审核的扩展名
const REVIEW_EXTENSIONS = new Set([
  '.bat', '.cmd', '.ps1', '.psm1'
]);

/**
 * 安全扫描 Skill 目录
 * @param {string} baseDir - Skill 根目录
 * @returns {SecurityResult}
 */
function scanSecurity(baseDir) {
  const issues = [];
  let needsReview = false;

  scanDirectory(baseDir, issues);

  // 判断结果
  const hasBlockIssues = issues.some(i => i.startsWith('[BLOCK]'));
  const hasWarnIssues = issues.some(i => i.startsWith('[WARN]'));

  if (hasBlockIssues) {
    return {
      result: 'block',
      issues
    };
  }

  if (hasWarnIssues || needsReview) {
    return {
      result: 'warn',
      issues
    };
  }

  return {
    result: 'pass',
    issues: []
  };
}

function scanDirectory(dir, issues) {
  const entries = fs.readdirSync(dir);
  
  entries.forEach(entry => {
    const fullPath = path.join(dir, entry);
    const stat = fs.lstatSync(fullPath);

    if (stat.isDirectory()) {
      scanDirectory(fullPath, issues);
    } else {
      scanFile(fullPath, issues);
    }
  });
}

function scanFile(filePath, issues) {
  const ext = path.extname(filePath).toLowerCase();

  // 检查文件类型
  if (DISALLOWED_EXTENSIONS.has(ext)) {
    issues.push(`[BLOCK] 禁止的文件类型: ${path.basename(filePath)} (${ext})`);
    return;
  }

  if (REVIEW_EXTENSIONS.has(ext)) {
    issues.push(`[WARN] 可执行脚本需要人工审核: ${path.basename(filePath)}`);
  }

  // 只扫描文本文件内容
  const textExtensions = new Set(['.md', '.js', '.ts', '.py', '.sh', '.txt', '.json', '.yaml', '.yml', '.html', '.css', '.md', '.markdown']);
  if (!textExtensions.has(ext)) {
    return;
  }

  // 读取文件内容扫描
  let content;
  try {
    content = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    // 如果读不了跳过
    return;
  }

  // 扫描危险模式
  DANGEROUS_PATTERNS.forEach(pattern => {
    if (pattern.test(content)) {
      issues.push(`[BLOCK] 检测到危险代码模式: ${pattern} in ${path.basename(filePath)}`);
    }
  });

  // 扫描敏感信息
  SENSITIVE_PATTERNS.forEach(pattern => {
    const matches = content.match(pattern);
    if (matches && matches.length > 0) {
      matches.forEach(() => {
        issues.push(`[WARN] 检测到可能的敏感信息: ${path.basename(filePath)}`);
      });
    }
  });
}

module.exports = {
  scanSecurity
};
