"""小红书页面弹窗 / 模态框 自动消除。

搜索、浏览时经常弹出登录引导、活动通知等遮罩层，
此模块负责在自动化流程中检测并关闭它们。
"""

from __future__ import annotations

import logging
import time

from .cdp import Page

logger = logging.getLogger(__name__)

# 常见的弹窗关闭按钮选择器（按匹配优先级排列）
_MODAL_CLOSE_SELECTORS = [
    # 通用 overlay 关闭按钮
    ".close-circle",
    ".close-button",
    ".modal-close",
    # 小红书特有
    ".note-detail-mask .close-circle",
    ".login-mask .icon-btn-wrapper",
    # d-dialog 弹窗关闭
    ".d-dialog .d-dialog-close",
    # 活动弹窗关闭
    ".activity-dialog .close",
    ".popup-close",
    # 通用 X 按钮
    '[class*="close"]',
]

# 遮罩层选择器（用于检测是否有弹窗）
_OVERLAY_SELECTORS = [
    ".login-mask",
    ".d-dialog-mask",
    ".note-detail-mask",
    ".activity-dialog",
    ".modal-overlay",
]


def dismiss_modal(page: Page, timeout: float = 3.0) -> bool:
    """尝试关闭页面上可能弹出的模态框/遮罩层。

    Args:
        page: CDP 页面对象。
        timeout: 最长等待时间（秒）。

    Returns:
        True 如果成功关闭了弹窗，False 表示没有检测到弹窗。
    """
    deadline = time.monotonic() + timeout
    dismissed = False

    while time.monotonic() < deadline:
        # 检测是否有遮罩层
        has_overlay = False
        for selector in _OVERLAY_SELECTORS:
            try:
                if page.has_element(selector):
                    has_overlay = True
                    break
            except Exception:
                pass

        if not has_overlay:
            break

        # 尝试点击关闭按钮
        for selector in _MODAL_CLOSE_SELECTORS:
            try:
                if page.has_element(selector):
                    page.click_element(selector)
                    logger.debug("已关闭弹窗: %s", selector)
                    dismissed = True
                    time.sleep(0.5)
                    break
            except Exception:
                continue

        # 如果没找到关闭按钮，尝试按 Escape 键
        if not dismissed:
            try:
                page.press_key("Escape")
                logger.debug("通过 Escape 键尝试关闭弹窗")
                time.sleep(0.5)
            except Exception:
                pass
            break

    if dismissed:
        logger.info("已自动消除页面弹窗")

    return dismissed
