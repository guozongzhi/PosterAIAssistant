import os
import sys
import time
import logging

sys.path.append(os.path.join(os.path.dirname(__file__), "skills/scripts"))

from skills.scripts.chrome_launcher import ensure_chrome
from skills.scripts.xhs.cdp import Browser
from skills.scripts.xhs.publish import _fill_publish_form, _upload_images, click_publish_button
import skills.scripts.xhs.publish as t_pub

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

# 安全拦截，防止发送给用户粉丝垃圾消息
original_click = t_pub.click_publish_button
def safe_click(page):
    logging.info("========【安全测试拦截】已拦截真实的发布点击动作！========")
    logging.info("请您在弹出的浏览器中观察：标题、正文、图片是否全部注入成功且没有出现报错提示。")
    time.sleep(30)
t_pub.click_publish_button = safe_click

def run_demo():
    logging.info("强制拉起前台物理 Chrome 隔离身...")
    # 关闭 XHS_EXTERNAL_CHROME，让程序自己管理独立的调试浏览器
    os.environ["XHS_EXTERNAL_CHROME"] = "false"
    ensure_chrome(port=9222, headless=False)
    
    browser = Browser(host="127.0.0.1", port=9222)
    browser.connect()
    page = browser.get_or_create_page()
    
    logging.info("正在导航到创作者中心发布页...")
    page.navigate("https://creator.xiaohongshu.com/publish/publish")
    time.sleep(4)
    
    # 检查是否在登录页
    html = page.evaluate("document.documentElement.outerHTML") or ""
    url = page.evaluate("window.location.href") or ""
    
    if "creator.xiaohongshu.com/login" in url or "扫码" in html:
        logging.info("🚨 脚本检测到：您当前位于无痕/隔离环境，尚未登录小红书！")
        logging.info("👉 请将目光转移到弹出的 Chrome 窗口，使用手机小红书 App 扫码登录...")
        
        # 轮询阻塞等待直到成功驶入发布页
        while True:
            current_url = page.evaluate("window.location.href") or ""
            if "publish/publish" in current_url:
                break
            time.sleep(2)
            
        logging.info("🎉 检测到扫码登录成功！静默 3 秒等待页面加载...")
        time.sleep(3)

    # 准备假图
    test_img = os.path.abspath("screenshots/01_inspire.png")
    if not os.path.exists(test_img):
        # 兜底
        import urllib.request
        test_img = "/tmp/xhs_test_img.png"
        urllib.request.urlretrieve("https://via.placeholder.com/600/0000FF/FFFFFF?text=PosterAITesting", test_img)
        
    logging.info("开始底层的 DataTransfer 假体注入图片...")
    from skills.scripts.xhs.publish import _click_publish_tab
    _click_publish_tab(page, "上传图文")
    time.sleep(2)
    _upload_images(page, [test_img])
    
    logging.info("开始底层 execCommand 剪贴板仿真注入图文数据...")
    _fill_publish_form(
        page, 
        title="无痕指纹自动填表体验", 
        content="这条全自动注入的图文完全使用 execCommand 纯原生机制，不触发任何按键事件。\n\n#抗风控 #自动化测试", 
        tags=["抗风控", "自动化测试"], 
        schedule_time=None, 
        is_original=True, 
        visibility="公开"
    )
    
    logging.info("✅ 魔法完成！您可以切回浏览器查看注入结果！")
    t_pub.click_publish_button(page)
    
if __name__ == "__main__":
    run_demo()
