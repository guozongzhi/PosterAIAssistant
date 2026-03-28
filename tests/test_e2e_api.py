import os
import sys
import time
import logging
import json

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))
sys.path.append(os.path.join(os.path.dirname(__file__), "..", "skills", "scripts"))

from skills.scripts.platforms.xhs.publish_pipeline import run_publish_pipeline
import skills.scripts.platforms.xhs.publish as t_pub
from skills.scripts.platforms.xhs.search import search_feeds
from skills.scripts.platforms.xhs.user_profile import get_user_profile
from skills.scripts.platforms.xhs.cdp import Browser

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

def test_api_interactions():
    logging.info("========【开始执行浏览器 API 端到端交互完整测试】========")
    host = "127.0.0.1"
    port = 9222
    
    # 建立统一的 Page 对象供后续 API 测试使用
    try:
         browser = Browser(host=host, port=port)
         browser.connect()
         page = browser.new_page()
         logging.info("✅ 成功获取浏览器 Page 对象")
    except Exception as e:
         logging.error("❌ 无法获取 Page 对象: %s", e)
         return

    # === 1. 发布测试（Dry-run 拦截） ===
    logging.info(">>> 正在进行 1/3: 自动化发布链路 API 调用模拟")
    original_click = t_pub.click_publish_button
    def safe_click(p):
        logging.info("========【安全测试拦截】成功劫持物理发布按钮！========")
        logging.info("DOM 快照截获：通过拦截防止测试污染生产。")
        time.sleep(5)
    t_pub.click_publish_button = safe_click

    test_img = os.path.abspath("screenshots/01_inspire.png")
    if not os.path.exists(test_img):
        os.makedirs(os.path.dirname(test_img), exist_ok=True)
        with open(test_img, 'wb') as f:
            f.write(b'fake_image_data')

    try:
        run_publish_pipeline(
            title="E2E 端到端防封号API交互测试",
            content="自动化测试长链路 API 交互\n#测试节点",
            images=[test_img],
            tags=["测试"],
            host=host,
            port=port,
            headless=False
        )
        logging.info("✅ 发布流水线验证成功 (Dry-run)")
    except Exception as e:
        logging.error("❌ 发布流水线验证失败：%s", e)

    # === 2. 搜索交互 API ===
    logging.info(">>> 正在进行 2/3: 搜索爬取 API 交互测试")
    try:
        search_res = search_feeds(
            page=page,
            keyword="AI 自动化"
        )
        logging.info("✅ 搜索 API 交互成功，获取 %d 条数据，抽样：\n%s", 
                     len(search_res), json.dumps([r.__dict__ for r in search_res[:1]], ensure_ascii=False, indent=2))
    except Exception as e:
        logging.error("❌ 搜索 API 交互失败：%s", e)

    # === 3. 用户主页交互 API ===
    logging.info(">>> 正在进行 3/3: 用户主页解析 API 交互测试")
    try:
        # 这里需要注意 user_profile 接的参数是 user_id 和 xsec_token
        # 也可以自己爬取
        # 但是之前看 grep 说 def get_user_profile(page: Page, user_id: str, xsec_token: str) -> UserProfileResponse:
        profile_res = get_user_profile(
            page=page,
            user_id="5b10e3034eacab20cf6cf938", 
            xsec_token=""
        )
        logging.info("✅ 用户主页交互成功，抓取帖子数据：%s", 
                     json.dumps(profile_res.__dict__, ensure_ascii=False, indent=2))
    except Exception as e:
        logging.error("❌ 用户主页交互失败：%s", e)

    logging.info("========【所有 API 测试节点执行完毕】========")
    
    try:
        browser.close_page(page)
        browser.close()
    except:
        pass

if __name__ == "__main__":
    test_api_interactions()
