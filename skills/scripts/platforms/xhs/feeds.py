"""首页 Feed 列表，对应 Go xiaohongshu/feeds.go。"""

from __future__ import annotations

import json
import logging
import time

from .cdp import Page
from .errors import NoFeedsError
from .types import Feed
from .urls import HOME_URL

logger = logging.getLogger(__name__)

# 从 __INITIAL_STATE__ 提取 feeds 的 JS
_EXTRACT_FEEDS_JS = """
(() => {
    if (window.__INITIAL_STATE__ &&
        window.__INITIAL_STATE__.feed &&
        window.__INITIAL_STATE__.feed.feeds) {
        const feeds = window.__INITIAL_STATE__.feed.feeds;
        const feedsData = feeds.value !== undefined ? feeds.value : feeds._value;
        if (feedsData) {
            return JSON.stringify(feedsData);
        }
    }
    return "";
})()
"""


def list_feeds(page: Page) -> list[Feed]:
    """获取首页 Feed 列表。

    Raises:
        NoFeedsError: 没有捕获到 feeds 数据。
    """
    page.navigate(HOME_URL)
    page.wait_for_load()
    page.wait_dom_stable()

    # 精准等待 feed 数据异步 hydrate（替代固定 sleep(3)）
    _wait_for_feed_data(page)

    result = page.evaluate(_EXTRACT_FEEDS_JS)
    if not result:
        raise NoFeedsError()

    feeds_data = json.loads(result)
    return [Feed.from_dict(f) for f in feeds_data]


def _wait_for_feed_data(page: Page, timeout: float = 15.0) -> None:
    """等待首页 feed 数据就绪。"""
    check_js = """
    (() => {
        try {
            const state = window.__INITIAL_STATE__;
            if (!state || !state.feed || !state.feed.feeds) return false;
            const feeds = state.feed.feeds;
            const data = feeds.value !== undefined ? feeds.value : feeds._value;
            return data && data.length > 0;
        } catch(e) { return false; }
    })()
    """
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        ready = page.evaluate(check_js)
        if ready:
            logger.debug("首页 feed 数据已就绪")
            return
        time.sleep(1.0)
    logger.warning("等待首页 feed 数据超时 (%.0fs)", timeout)
