import os
import sys
import time
import logging

# Ensure we can import from the skills folder
sys.path.append(os.path.join(os.path.dirname(__file__), "skills/scripts"))

from skills.scripts.publish_pipeline import run_publish_pipeline
import skills.scripts.xhs.publish as t_pub

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

# 安全拦截，防止发送给用户粉丝垃圾消息
original_click = t_pub.click_publish_button
def safe_click(page):
    logging.info("========【安全测试拦截】已拦截真实的发布点击动作！========")
    logging.info("请您在弹出的浏览器中观察：标题、正文、图片是否全部注入成功且没有出现报错提示。")
    time.sleep(30) # 给用户留出半分钟时间观察浏览器窗口
    
t_pub.click_publish_button = safe_click

# 生成一张测试图片
test_img = os.path.abspath("screenshots/01_inspire.png")
if not os.path.exists(test_img):
    logging.info("测试图片不存在，使用回退计划... 其实这肯定存在")

logging.info("开始启动测试流水线...")
res = run_publish_pipeline(
    title="无头防封号极限测试",
    content="此条基于底层架构：\nDataTransfer 注入图片 + execCommand 文本。\n\n#自动化开发专研 #防封号研究",
    images=[test_img],
    tags=["测试", "防封"],
    host="127.0.0.1",
    port=9222,
    headless=False
)

logging.info("测试脚本执行完毕。结果输出：%s", res)
