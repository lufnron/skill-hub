
const fs = require('fs');
const path = require('path');
const simpleGit = require('simple-git');
require('dotenv').config();

/**
 * Git 服务 - 将上传的技能源代码提交到远程仓库
 */

const GIT_REMOTE_URL = process.env.GIT_REMOTE_URL || 'https://github.com/lufnron/skills.git';
const GIT_LOCAL_PATH = process.env.GIT_LOCAL_PATH || 'D:/skillhub/repo/skills';
const GIT_USER_NAME = process.env.GIT_USER_NAME || 'skillhub-bot';
const GIT_USER_EMAIL = process.env.GIT_USER_EMAIL || 'skillhub@localhost';
const GIT_SKILLS_SUBDIR = process.env.GIT_SKILLS_SUBDIR || ''; // 技能存放的子目录，例如 'skills'

/**
 * 确保本地仓库存在，不存在则克隆
 */
async function ensureRepoExists() {
  const isGitRepo = fs.existsSync(path.join(GIT_LOCAL_PATH, '.git'));
  
  if (!fs.existsSync(GIT_LOCAL_PATH) || !isGitRepo) {
    console.log(`Cloning Git repository from ${GIT_REMOTE_URL}...`);
    
    // 如果目录存在但不是git仓库，先删除
    if (fs.existsSync(GIT_LOCAL_PATH) && !isGitRepo) {
      fs.rmSync(GIT_LOCAL_PATH, { recursive: true, force: true });
    }
    
    const git = simpleGit(path.dirname(GIT_LOCAL_PATH));
    await git.clone(GIT_REMOTE_URL, GIT_LOCAL_PATH);
    
    // 配置用户信息
    const gitRepo = simpleGit(GIT_LOCAL_PATH);
    await gitRepo.init();
    await gitRepo.raw(['config', 'user.name', GIT_USER_NAME]);
    await gitRepo.raw(['config', 'user.email', GIT_USER_EMAIL]);
    
    // 添加远程
    try {
      await gitRepo.addRemote('origin', GIT_REMOTE_URL);
    } catch (e) {
      // 如果远程已经存在，忽略
    }

    // 确保 skills 目录存在
    if (!fs.existsSync(path.join(GIT_LOCAL_PATH, 'skills'))) {
      fs.mkdirSync(path.join(GIT_LOCAL_PATH, 'skills'), { recursive: true });
      await gitRepo.add('skills/');
      await gitRepo.commit('Initialize skills directory');
      await gitRepo.push();
    }
    
    console.log('Git repository cloned successfully');
  } else {
    console.log('Git repository already exists');
    // 确保 skills 目录存在
    if (!fs.existsSync(path.join(GIT_LOCAL_PATH, 'skills'))) {
      fs.mkdirSync(path.join(GIT_LOCAL_PATH, 'skills'), { recursive: true });
    }
    // 拉取最新
    const git = simpleGit(GIT_LOCAL_PATH);
    await git.pull();
  }
}

/**
 * 提交解压后的源代码到 Git
 * @param {string} skillName - Skill 名称
 * @param {string} version - 版本号
 * @param {string} authorName - 作者名称
 * @returns {Promise<{commitHash: string, commitMessage: string}>}
 */
async function commitSourceCode(skillName, version, authorName) {
  // 确保仓库存在并拉取最新
  await ensureRepoExists();
  
  const git = simpleGit(GIT_LOCAL_PATH);
  const targetDir = GIT_SKILLS_SUBDIR ? `${GIT_SKILLS_SUBDIR}/${skillName}/` : `${skillName}/`;
  
  // 配置用户信息（确保每次都正确）
  await git.raw(['config', 'user.name', GIT_USER_NAME]);
  await git.raw(['config', 'user.email', GIT_USER_EMAIL]);
  
  // pull 最新
  await git.pull();
  
  // add 整个目录的变化 - 如果目录刚创建，add . 保证能识别新增
  await git.add('.');
  await git.add(targetDir);
  
  // commit
  const commitMessage = `Add/Update ${skillName} v${version} by ${authorName}`;
  // 如果没有变化，commit 会失败，忽略
  try {
    await git.commit(commitMessage);
  } catch (err) {
    console.log('[git] Nothing to commit, continuing');
  }
  
  // push
  try {
    await git.push();
  } catch (err) {
    console.warn(`[git] Push warning: ${err.message}. Local commit succeeded, but push to remote failed.`);
    // push 失败不影响，本地已经提交了
  }
  
  // 获取 commit hash
  const log = await git.log({ n: 1 });
  const latestCommit = log.latest;
  
  console.log(`Git committed: ${latestCommit.hash} - ${commitMessage}`);
  
  return {
    commitHash: latestCommit.hash,
    commitMessage
  };
}

/**
 * 获取当前状态
 */
async function status() {
  if (!fs.existsSync(GIT_LOCAL_PATH)) {
    return { exists: false };
  }
  const git = simpleGit(GIT_LOCAL_PATH);
  const status = await git.status();
  return {
    exists: true,
    status
  };
}

module.exports = {
  ensureRepoExists,
  commitSourceCode,
  status
};
