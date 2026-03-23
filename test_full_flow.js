const { chromium } = require('playwright');

(async () => {
  console.log('=== SkillHub 自动化测试 ===\n');
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // 测试1: 未登录访问首页
    console.log('🧪 测试1: 未登录访问首页');
    await page.goto('http://localhost:8080');
    await page.waitForSelector('.ant-list-item', { timeout: 10000 });
    console.log('✅ 首页加载成功，未登录可以访问');
    console.log('');

    // 测试2: 未登录可以看到技能列表
    console.log('🧪 测试2: 未登录查看技能列表');
    const items = await page.$$('.ant-list-item');
    console.log(`✅ 加载了 ${items.length} 个技能`);
    console.log('');

    // 测试3: 需要登录功能跳转到登录
    console.log('🧪 测试3: 点击"我的技能"跳转到登录');
    await page.click('text=我的技能');
    await page.waitForSelector('text=登录', { timeout: 5000 });
    console.log('✅ 需要登录，跳转到登录页');
    console.log('');

    // 测试4: 登录
    console.log('🧪 测试4: 用户登录');
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'admin123');
    await page.click('button:has-text("登录")');
    await page.waitForSelector('text=我的技能', { timeout: 5000 });
    console.log('✅ 登录成功，跳转到首页');
    console.log('');

    // 测试5: 访问我的技能
    console.log('🧪 测试5: 访问我的技能列表');
    await page.click('text=我的技能');
    await page.waitForSelector('.ant-list-item', { timeout: 5000 });
    console.log('✅ 我的技能加载成功');
    console.log('');

    // 截图保存
    await page.screenshot({ path: 'test-result.png', fullPage: true });
    console.log(`📸 截图已保存到 test-result.png`);

    console.log('\n🎉 基础功能测试通过！');
    console.log('\n测试点总结：');
    console.log('✅ 未登录可以访问首页');
    console.log('✅ 未登录可以浏览技能');
    console.log('✅ 需要登录的页面会跳转到登录');
    console.log('✅ 登录可以正常访问');
    console.log('✅ 我的技能正常加载');

  } catch (error) {
    console.error('❌ 测试失败:', error);
    await page.screenshot({ path: 'test-error.png', fullPage: true });
  } finally {
    // await browser.close();
  }
})();
