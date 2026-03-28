"""发布编排器：下载 → 登录检查 → 发布 → 报告。"""

from __future__ import annotations

import json
import logging
import sys

from core.image_downloader import process_images
from core.title_utils import calc_title_length
from platforms.xhs.cdp import Browser
from platforms.xhs.login import check_login_status
from platforms.xhs.publish import publish_image_content
from platforms.xhs.publish_video import publish_video_content
from platforms.xhs.types import PublishImageContent, PublishVideoContent

logger = logging.getLogger(__name__)


def run_publish_pipeline(
    title: str,
    content: str,
    images: list[str] | None = None,
    video: str | None = None,
    tags: list[str] | None = None,
    schedule_time: str | None = None,
    is_original: bool = False,
    visibility: str = "",
    host: str = "127.0.0.1",
    port: int = 9222,
    account: str = "",
    headless: bool = False,
) -> dict:
    """执行完整发布流水线。

    当 headless=True 且未登录时，自动降级到有窗口模式。

    Returns:
        发布结果字典。
    """
    # 标题长度校验
    title_len = calc_title_length(title)
    if title_len > 20:
        return {"success": False, "error": f"标题长度超限: {title_len}/20"}

    # 封印机制：防止脚本死循环极速发文（5分钟冷却）
    import os, time
    config_dir = "/app/user_config/.xhs" if os.path.exists("/app/user_config") else os.path.expanduser("~/.xhs")
    history_file = os.path.join(config_dir, "publish_history.json")
    if os.path.exists(history_file):
        with open(history_file, "r") as f:
            try:
                history = json.load(f)
                last_time = history.get(account, 0)
                if time.time() - last_time < 300: # 5分钟 = 300秒
                    logger.warning(f"账号 {account} 触发发文冷却限制（5分钟内只能发1篇）")
                    return {"success": False, "error": "触发发文冷却限制，请5分钟后再试"}
            except Exception:
                pass

    # 处理图片（下载 URL / 验证本地路径）
    local_images: list[str] = []
    if images:
        local_images = process_images(images)
        if not local_images:
            return {"success": False, "error": "没有有效的图片"}

    # 连接浏览器前先确保 Chrome 已启动（如果未启动则拉起）
    from core.chrome_launcher import ensure_chrome
    if not ensure_chrome(port=port, headless=headless):
        return {"success": False, "error": f"未能启动或连接 Chrome (port={port})"}

    browser = Browser(host=host, port=port)
    browser.connect()

    try:
        page = browser.new_page()
        try:
            # 登录检查
            if not check_login_status(page):
                browser.close_page(page)
                browser.close()

                # Headless 自动降级：切换到有窗口模式
                if headless:
                    from core.chrome_launcher import restart_chrome

                    logger.info("Headless 模式未登录，切换到有窗口模式...")
                    restart_chrome(port=port, headless=False)
                    return {
                        "success": False,
                        "error": "未登录",
                        "action": "switched_to_headed",
                        "message": "已切换到有窗口模式，请在浏览器中扫码登录",
                        "exit_code": 1,
                    }

                return {
                    "success": False,
                    "error": "未登录",
                    "exit_code": 1,
                }

            # 发布
            if video:
                publish_video_content(
                    page,
                    PublishVideoContent(
                        title=title,
                        content=content,
                        tags=tags or [],
                        video_path=video,
                        schedule_time=schedule_time,
                        visibility=visibility,
                    ),
                )
            else:
                publish_image_content(
                    page,
                    PublishImageContent(
                        title=title,
                        content=content,
                        tags=tags or [],
                        image_paths=local_images,
                        schedule_time=schedule_time,
                        is_original=is_original,
                        visibility=visibility,
                    ),
                )

            # 记录成功发文时间戳用于冷却
            try:
                os.makedirs(config_dir, exist_ok=True)
                hist = {}
                if os.path.exists(history_file):
                    with open(history_file, "r") as f:
                        hist = json.load(f)
                hist[account] = time.time()
                with open(history_file, "w") as f:
                    json.dump(hist, f)
            except Exception as e:
                logger.warning(f"记录冷却时间失败: {e}")

            return {
                "success": True,
                "title": title,
                "content_length": len(content),
                "images": len(local_images),
                "video": video or "",
                "status": "发布完成",
            }

        finally:
            browser.close_page(page)
    finally:
        browser.close()


def main() -> None:
    """CLI 入口（被 cli.py 的 publish/publish-video 子命令调用时使用）。"""
    import argparse

    parser = argparse.ArgumentParser(description="小红书发布流水线")
    parser.add_argument("--title-file", required=True, help="标题文件路径")
    parser.add_argument("--content-file", required=True, help="正文文件路径")
    parser.add_argument("--images", nargs="*", help="图片路径或 URL 列表")
    parser.add_argument("--video", help="视频文件路径")
    parser.add_argument("--tags", nargs="*", help="标签列表")
    parser.add_argument("--schedule-at", help="定时发布时间 (ISO8601)")
    parser.add_argument("--original", action="store_true", help="声明原创")
    parser.add_argument("--visibility", default="", help="可见范围")
    parser.add_argument("--headless", action="store_true", help="无头模式（未登录自动降级）")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=9222)
    parser.add_argument("--account", default="")
    args = parser.parse_args()

    # 读取标题和正文
    with open(args.title_file, encoding="utf-8") as f:
        title = f.read().strip()
    with open(args.content_file, encoding="utf-8") as f:
        content = f.read().strip()

    result = run_publish_pipeline(
        title=title,
        content=content,
        images=args.images,
        video=args.video,
        tags=args.tags,
        schedule_time=args.schedule_at,
        is_original=args.original,
        visibility=args.visibility,
        host=args.host,
        port=args.port,
        account=args.account,
        headless=args.headless,
    )

    print(json.dumps(result, ensure_ascii=False, indent=2))
    exit_code = result.get("exit_code", 0 if result["success"] else 2)
    sys.exit(exit_code)


if __name__ == "__main__":
    main()
