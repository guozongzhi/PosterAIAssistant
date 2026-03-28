"""诊断搜索页 DOM 结构（深度版）。"""
import sys
import json
import time

sys.path.insert(0, "scripts")
from platforms.xhs.cdp import Browser

browser = Browser(host="127.0.0.1", port=9222)
browser.connect()
page = browser.new_page()

page.navigate("https://www.xiaohongshu.com/search_result?keyword=%E7%BE%8E%E9%A3%9F&source=web_explore_feed")
page.wait_for_load()
time.sleep(10)

# 获取整个页面的 outerHTML 的前 5000 个字符来分析结构
html_check = page.evaluate("document.documentElement.outerHTML.length")
print(f"Total HTML length: {html_check}")

# 检查页面标题
title = page.evaluate("document.title")
print(f"Page title: {title}")

# 检查是否跳转到了登录页
url = page.evaluate("window.location.href")
print(f"Current URL: {url}")

# 检查有没有登录相关的遮罩
login_check = page.evaluate("""
(() => {
    const loginModal = document.querySelector('.login-container, .qrcode-login, [class*=login-modal], [class*=LoginModal]');
    const captcha = document.querySelector('[class*=captcha], [class*=verify]');
    return JSON.stringify({
        hasLoginModal: !!loginModal,
        hasCaptcha: !!captcha,
        loginModalClass: loginModal ? loginModal.className : 'none',
    });
})()
""")
print(f"Login/captcha check: {login_check}")

# 获取 body 下的前几层 DOM 结构
structure = page.evaluate("""
(() => {
    function getStructure(el, depth) {
        if (depth > 3) return null;
        const children = Array.from(el.children || []).slice(0, 10);
        return {
            tag: el.tagName,
            cls: (el.className || '').toString().slice(0, 80),
            id: el.id || '',
            childCount: el.children?.length || 0,
            children: children.map(c => getStructure(c, depth + 1)).filter(Boolean)
        };
    }
    return JSON.stringify(getStructure(document.body, 0));
})()
""")
data = json.loads(structure)
print("DOM structure:")
print(json.dumps(data, indent=2, ensure_ascii=False))

browser.close_page(page)
browser.close()
