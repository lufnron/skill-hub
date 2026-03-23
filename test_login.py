
from playwright.sync_api import sync_playwright
import time

def test_login_and_token():
    with sync_playwright() as p:
        # 打开浏览器
        browser = p.chromium.launch(headless=False)
        page = browser.new_page()
        
        # 访问页面
        page.goto("http://localhost:5173")
        time.sleep(1)
        
        print("=== 页面加载完成 ===")
        
        # 点击登录按钮
        page.click("text=登录")
        time.sleep(1)
        
        # 输入用户名密码
        page.fill("[placeholder='请输入用户名']", "admin")
        page.fill("[placeholder='请输入密码']", "your_password")
        time.sleep(1)
        
        # 点击登录提交
        page.click("button:has-text('登录')")
        time.sleep(2)
        
        # 获取 localStorage 中的 token
        token = page.evaluate("() => localStorage.getItem('token')")
        print(f"=== 登录后 token 存在: {token is not None} ===")
        if token:
            print(f"token 长度: {len(token)}")
        
        # 进入上传页面
        page.click("text=上传技能")
        time.sleep(1)
        
        # 再看看 token
        token_after_navigate = page.evaluate("() => localStorage.getItem('token')")
        print(f"=== 跳转上传后 token 存在: {token_after_navigate is not None} ===")
        
        # 刷新页面
        page.reload()
        time.sleep(2)
        
        # 刷新后再看 token
        token_after_refresh = page.evaluate("() => localStorage.getItem('token')")
        print(f"=== 刷新后 token 存在: {token_after_refresh is not None} ===")
        
        # 检查 Navbar 是否显示用户名
        has_admin = page.locator("text=admin").is_visible()
        print(f"=== Navbar 显示 admin: {has_admin} ===")
        
        if not has_admin:
            # 检查是否显示登录按钮
            has_login = page.locator("text=登录").is_visible()
            print(f"=== 显示登录按钮: {has_login} ===")
        
        input("=== 按回车关闭浏览器 ===")
        browser.close()

if __name__ == "__main__":
    test_login_and_token()
