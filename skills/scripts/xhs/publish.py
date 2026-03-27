"""图文发布，对应 Go xiaohongshu/publish.go（837 行）。"""

from __future__ import annotations

import json
import logging
import random
import re
import time

import base64
from .cdp import Page
from .errors import ContentTooLongError, PublishError, TitleTooLongError, UploadTimeoutError
from .selectors import (
    CONTENT_EDITOR,
    CONTENT_LENGTH_ERROR,
    CREATOR_TAB,
    DATETIME_INPUT,
    FILE_INPUT,
    IMAGE_PREVIEW,
    ORIGINAL_SWITCH,
    ORIGINAL_SWITCH_CARD,
    POPOVER,
    PUBLISH_BUTTON,
    SCHEDULE_SWITCH,
    TAG_FIRST_ITEM,
    TAG_TOPIC_CONTAINER,
    TITLE_INPUT,
    TITLE_MAX_SUFFIX,
    UPLOAD_CONTENT,
    VISIBILITY_DROPDOWN,
    VISIBILITY_OPTIONS,
)
from .types import PublishImageContent
from .urls import PUBLISH_URL

logger = logging.getLogger(__name__)


def publish_image_content(page: Page, content: PublishImageContent) -> None:
    """发布图文内容（填写表单 + 点击发布）。"""
    fill_publish_form(page, content)
    click_publish_button(page)


def fill_publish_form(page: Page, content: PublishImageContent) -> None:
    """填写图文发布表单，不点击发布按钮。"""
    if not content.image_paths:
        raise PublishError("图片不能为空")

    _navigate_to_publish_page(page)
    _click_publish_tab(page, "上传图文")
    time.sleep(1)

    _upload_images(page, content.image_paths)

    tags = content.tags[:10] if len(content.tags) > 10 else content.tags
    if len(content.tags) > 10:
        logger.warning("标签数量超过10，截取前10个")

    logger.info(
        "发布内容: title=%s, images=%d, tags=%d, schedule=%s, original=%s, visibility=%s",
        content.title,
        len(content.image_paths),
        len(tags),
        content.schedule_time,
        content.is_original,
        content.visibility,
    )

    _fill_publish_form(
        page,
        content.title,
        content.content,
        tags,
        content.schedule_time,
        content.is_original,
        content.visibility,
    )


def click_publish_button(page: Page) -> None:
    """点击发布按钮并等待成功跳转或提示。"""
    # 策略 1: 使用 CSS 选择器触发物理 CDP 点击
    if page.has_element(PUBLISH_BUTTON):
        try:
            page.click_element(PUBLISH_BUTTON)
            time.sleep(0.5)
        except Exception:
            pass

    # 策略 2: 无论如何追加一次原生 JS 强点（无视遮挡）
    page.evaluate(f"""
        (() => {{
            const btn = document.querySelector({json.dumps(PUBLISH_BUTTON)});
            if (btn && !btn.disabled) {{
                btn.click();
            }}
            const btns = document.querySelectorAll('button');
            for (const b of btns) {{
                if (b.textContent.trim() === '发布' && !b.disabled) {{
                    b.click();
                }}
            }}
        }})()
    """)

    logger.info("已点击发布按钮，等待确认...")
    
    # 循环检查是否发布成功（跳转到管理页或出现成功提示）
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        url = page.evaluate("window.location.href")
        if "manage" in url or "note-manager" in url:
            logger.info("发布确认成功：已跳转到管理页面")
            return
            
        # 检测错误弹窗 (Toast, Modal, 提示, 以及风控验证码)
        error_msg = page.evaluate("""
            (() => {
                // 首先检测验证码弹窗
                if (document.querySelector('.fe-captcha-app') || document.querySelector('.captcha-modal')) {
                    return "当前账号发布被小红书风控拦截，弹出了安全验证码，请登录小红书网页端手动解除验证。";
                }
                
                const selectors = [
                    '.ant-message', '.reds-toast', '.d-toast', 
                    '.publish-error', '.publish-warning',
                    '.ant-modal-content', '.reds-modal-content', '.d-modal-content',
                    '.d-dialog-content', '.d-dialog-body .content'
                ];
                for (const selector of selectors) {
                    const elements = document.querySelectorAll(selector);
                    for (const el of elements) {
                        const txt = (el.textContent || "").trim();
                        if (!txt.includes('发布成功') && !txt.includes('已发布') && txt.length > 0) {
                             if (txt.includes('敏感') || txt.includes('规范') || txt.includes('重复') || 
                                 txt.includes('审核') || txt.includes('频率') || txt.includes('太快') ||
                                 txt.includes('失败') || txt.includes('重新编辑') || txt.includes('不能发布') || txt.includes('当前限制')) {
                                  return txt;
                             }
                        }
                    }
                }
                return "";
            })()
        """)
        if error_msg:
            logger.error("检测到发布拦截或错误提示: %s", error_msg)
            raise PublishError(f"拦截提示: {error_msg}")

        has_success_toast = page.evaluate("""
            (() => {
                const toasts = document.querySelectorAll('.ant-message, .reds-toast, .d-toast');
                for (const t of toasts) {
                    const txt = t.textContent;
                    if (txt.includes('发布成功') || txt.includes('已发布')) return true;
                }
                return false;
            })()
        """)
        if has_success_toast:
            logger.info("发布确认成功：检测到成功提示")
            time.sleep(1)
            return
            
        time.sleep(1)
        
    # 超时后，检查发布按钮是否还在，如果还在并且不是 disabled 状态，大概率发布失败了
    is_btn_active = page.evaluate(f"""
        (() => {{
            const btn = document.querySelector({json.dumps(PUBLISH_BUTTON)});
            if (btn && !btn.disabled) return true;
            
            const btns = document.querySelectorAll('button');
            for (const b of btns) {{
                if (b.textContent.trim() === '发布' && !b.disabled) {{
                    return true;
                }}
            }}
            return false;
        }})()
    """)
    if is_btn_active:
         import os
         if os.path.exists("/app/user_config"):
             debug_dir = "/app/user_config/debug"
         else:
             debug_dir = os.path.expanduser("~/.xhs/debug")
         os.makedirs(debug_dir, exist_ok=True)
         try:
             html = page.evaluate("document.documentElement.outerHTML")
             with open(os.path.join(debug_dir, "timeout_debug.html"), "w", encoding="utf-8") as f:
                 f.write(html)
             logger.info(f"已将超时现场页面源码保存到 {os.path.join(debug_dir, 'timeout_debug.html')}")
         except Exception as e:
             logger.error(f"保存调试信息失败: {e}")
         raise PublishError("发布超时(30s)：页面未进行跳转，且发布按钮仍处于激活状态，可能是未知错误阻止了发布。")

    logger.warning("发布后未检测到明确的成功跳转或提示，但这并不代表失败")
    time.sleep(2)


def save_as_draft(page: Page) -> None:
    """点击「暂存离开」按钮保存草稿。"""
    clicked = page.evaluate(
        """
        (() => {
            const buttons = document.querySelectorAll('button.custom-button');
            for (const btn of buttons) {
                if (btn.textContent.trim() === '暂存离开') {
                    btn.click();
                    return true;
                }
            }
            return false;
        })()
        """
    )
    if clicked:
        time.sleep(2)
        logger.info("已点击「暂存离开」，内容已保存到草稿箱")
    else:
        logger.warning("未找到「暂存离开」按钮")
        raise PublishError("未找到「暂存离开」按钮")


def _navigate_to_publish_page(page: Page) -> None:
    page.navigate(PUBLISH_URL)
    page.wait_for_load(timeout=300)
    time.sleep(3)
    page.wait_dom_stable()
    time.sleep(2)


def _click_publish_tab(page: Page, tab_name: str) -> None:
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        found = page.evaluate(
            f"""
            (() => {{
                let tabs = document.querySelectorAll({json.dumps(CREATOR_TAB)});
                for (const tab of tabs) {{
                    const titleSpan = tab.querySelector('span.title');
                    const tabText = titleSpan ? titleSpan.textContent.trim() : tab.textContent.trim();
                    if (tabText === {json.dumps(tab_name)}) {{
                        const rect = tab.getBoundingClientRect();
                        const style = window.getComputedStyle(tab);
                        if (rect.width === 0 || rect.height === 0) continue;
                        if (rect.left < 0 || rect.top < 0) continue;
                        if (style.display === 'none' || style.visibility === 'hidden') continue;
                        const x = rect.left + rect.width / 2;
                        const y = rect.top + rect.height / 2;
                        const target = document.elementFromPoint(x, y);
                        if (target === tab || tab.contains(target)) {{
                            tab.click();
                            return 'clicked';
                        }}
                        return 'blocked';
                    }}
                }}
                
                const allElements = document.querySelectorAll('*');
                for (const el of allElements) {{
                    if (el.children.length === 0 && el.textContent.trim() === {json.dumps(tab_name)}) {{
                        const rect = el.getBoundingClientRect();
                        const style = window.getComputedStyle(el);
                        if (rect.width === 0 || rect.height === 0) continue;
                        if (rect.left < 0 || rect.top < 0) continue;
                        if (style.display === 'none' || style.visibility === 'hidden') continue;
                        el.click();
                        return 'clicked';
                    }}
                }}
                
                return 'not_found';
            }})()
            """
        )
        if found == "clicked":
            return
        if found == "blocked":
            _remove_pop_cover(page)
        time.sleep(0.2)
    raise PublishError(f"没有找到发布 TAB - {tab_name}")


def _remove_pop_cover(page: Page) -> None:
    if page.has_element(POPOVER):
        page.remove_element(POPOVER)
    x = 380 + random.randint(0, 100)
    y = 20 + random.randint(0, 60)
    page.mouse_click(float(x), float(y))


def _upload_images(page: Page, image_paths: list[str]) -> None:
    import os
    import mimetypes
    valid_paths = [p for p in image_paths if os.path.exists(p)]
    if not valid_paths:
        raise PublishError("没有有效的图片文件")

    setup_ok = page.evaluate("""
        (() => {
            const inputs = Array.from(document.querySelectorAll('input[type="file"]'));
            const input = inputs.find(el => {
                const accept = el.getAttribute('accept') || '';
                return accept.includes('image') || accept.includes('.jpg') || accept.includes('.png');
            });
            if (!input) return false;
            window.__xhs_dt = new DataTransfer();
            window.__xhs_upload_input = input;
            return true;
        })()
    """)
    if not setup_ok:
        raise PublishError("未找到支持图片的上传控件")

    logger.info("开始使用 DataTransfer 逐张注入上传 %d 张图片", len(valid_paths))
    
    for i, path in enumerate(valid_paths):
        with open(path, "rb") as f:
            b64 = base64.b64encode(f.read()).decode("utf-8")
        name = os.path.basename(path)
        mime_type = mimetypes.guess_type(path)[0] or "image/jpeg"
        
        ok = page.evaluate(f"""
            (() => {{
                try {{
                    const binary = atob({json.dumps(b64)});
                    const bytes = new Uint8Array(binary.length);
                    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
                    const blob = new Blob([bytes], {{ type: {json.dumps(mime_type)} }});
                    window.__xhs_dt.items.add(new File([blob], {json.dumps(name)}, {{ type: {json.dumps(mime_type)} }}));
                    return true;
                }} catch (e) {{
                    return false;
                }}
            }})()
        """)
        if not ok:
            raise PublishError(f"图片文件 {{name}} 解析注入失败")

    trigger_ok = page.evaluate("""
        (() => {
            if (!window.__xhs_upload_input || !window.__xhs_dt) return false;
            const input = window.__xhs_upload_input;
            Object.defineProperty(input, 'files', { value: window.__xhs_dt.files, writable: false });
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('input', { bubbles: true }));
            delete window.__xhs_dt;
            delete window.__xhs_upload_input;
            return true;
        })()
    """)
    if not trigger_ok:
        raise PublishError("最终触发上传事件失败")
        
    _wait_for_upload_complete(page, len(valid_paths))
    time.sleep(1)


def _wait_for_upload_complete(page: Page, expected_count: int) -> None:
    max_wait = 60.0
    start = time.monotonic()
    while time.monotonic() - start < max_wait:
        count = page.get_elements_count(IMAGE_PREVIEW)
        if count >= expected_count:
            logger.info("图片上传完成: %d", count)
            return
            
        has_error = page.evaluate("""
            (() => {
                const errs = document.querySelectorAll('.upload-error, .upload-fail, .ant-message-error, .reds-toast');
                for (const e of errs) {
                    const txt = e.textContent || "";
                    if (txt.includes('上传失败') || txt.includes('格式不支持') || txt.includes('过大')) {
                        return txt.trim();
                    }
                }
                return "";
            })()
        """)
        if has_error:
            raise UploadTimeoutError(f"图片上传失败: {has_error}")
            
        time.sleep(0.5)
    raise UploadTimeoutError(f"第{expected_count}张图片上传超时(60s)")


def _extract_hashtags_from_content(content: str, tags: list[str]) -> tuple[str, list[str]]:
    lines = content.rstrip().split("\n")
    if lines:
        last_line = lines[-1].strip()
        hashtag_pattern = re.compile(r"^(#\S+\s*)+$")
        if hashtag_pattern.match(last_line):
            extracted = re.findall(r"#(\S+)", last_line)
            existing = {t.lstrip("#") for t in tags}
            merged = list(tags)
            for t in extracted:
                if t not in existing:
                    merged.append(t)
                    existing.add(t)
            cleaned = "\n".join(lines[:-1]).rstrip()
            return cleaned, merged
    return content, list(tags)


def fill_text_via_clipboard(page: Page, selector: str, text: str) -> None:
    success = page.evaluate(f"""
        (() => {{
            const el = document.querySelector({json.dumps(selector)});
            if (!el) return false;
            el.focus();
            if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {{
                el.value = '';
                document.execCommand('selectAll', false);
                document.execCommand('insertText', false, {json.dumps(text)});
                el.dispatchEvent(new Event('input', {{ bubbles: true }}));
                el.dispatchEvent(new Event('change', {{ bubbles: true }}));
            }} else {{
                el.textContent = '';
                document.execCommand('selectAll', false);
                document.execCommand('insertText', false, {json.dumps(text)});
                el.dispatchEvent(new Event('input', {{ bubbles: true }}));
            }}
            return true;
        }})()
    """)
    if not success:
        raise PublishError(f"未找到输入框元素或注入失败: {{selector}}")

def _fill_publish_form(page, title, content, tags, schedule_time, is_original, visibility) -> None:
    content, tags = _extract_hashtags_from_content(content, tags)
    from title_utils import calc_title_length
    title_len = calc_title_length(title)
    if title_len > 20:
        raise TitleTooLongError(str(title_len), "20")
    
    from .human import sleep_random
    fill_text_via_clipboard(page, TITLE_INPUT, title)
    sleep_random(500, 1000)
    _check_title_max_length(page)
    sleep_random(1000, 1500)
    content_selector = _find_content_element(page)
    
    fill_text_via_clipboard(page, content_selector, content)
    sleep_random(1000, 1500)
    page.evaluate(f"document.querySelector({json.dumps(TITLE_INPUT)})?.click()")
    if tags:
        _input_tags(page, content_selector, tags)
    sleep_random(800, 1200)
    _check_content_max_length(page)
    if schedule_time:
        _set_schedule_publish(page, schedule_time)
    _set_visibility(page, visibility)
    if is_original:
        try:
            _set_original(page)
        except Exception as e:
            logger.warning("设置原创声明失败: %s", e)
    logger.info("表单填写完成，等待确认发布")


def _find_content_element(page: Page) -> str:
    if page.has_element(CONTENT_EDITOR):
        return CONTENT_EDITOR
    found = page.evaluate("""
        (() => {
            const ps = document.querySelectorAll('p');
            for (const p of ps) {
                const placeholder = p.getAttribute('data-placeholder');
                if (placeholder && placeholder.includes('输入正文描述')) {
                    let current = p;
                    for (let i = 0; i < 5; i++) {
                        current = current.parentElement;
                        if (!current) break;
                        if (current.getAttribute('role') === 'textbox') return 'found';
                    }
                }
            }
            return '';
        })()
    """)
    if found == "found":
        return "[role='textbox']"
    raise PublishError("没有找到内容输入框")


def _check_title_max_length(page: Page) -> None:
    text = page.get_element_text(TITLE_MAX_SUFFIX)
    if text:
        parts = text.split("/")
        if len(parts) == 2:
            raise TitleTooLongError(parts[0], parts[1])
        raise TitleTooLongError(text, "?")


def _check_content_max_length(page: Page) -> None:
    text = page.get_element_text(CONTENT_LENGTH_ERROR)
    if text:
        parts = text.split("/")
        if len(parts) == 2:
            raise ContentTooLongError(parts[0], parts[1])
        raise ContentTooLongError(text, "?")


def _input_tags(page: Page, content_selector: str, tags: list[str]) -> None:
    time.sleep(1)
    # 彻底弃用物理按键 ArrowDown 的落后做法
    page.evaluate(f"""
        (() => {{
            const el = document.querySelector({json.dumps(content_selector)});
            if (!el) return;
            el.focus();
            // 移动光标到末尾
            if (typeof window.getSelection !== 'undefined' && typeof document.createRange !== 'undefined') {{
                const range = document.createRange();
                range.selectNodeContents(el);
                range.collapse(false);
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(range);
            }}
            document.execCommand('insertText', false, '\\n\\n');
        }})()
    """)
    time.sleep(1)
    for tag in tags:
        tag = tag.lstrip("#")
        _input_single_tag(page, content_selector, tag)


def _input_single_tag(page: Page, content_selector: str, tag: str) -> None:
    full_tag = "#" + tag
    page.evaluate(f"""
        (() => {{
            const el = document.querySelector({json.dumps(content_selector)});
            if (!el) return;
            el.focus();
            document.execCommand('insertText', false, {json.dumps(full_tag)});
            el.dispatchEvent(new Event('input', {{ bubbles: true }}));
        }})()
    """)
    deadline = time.monotonic() + 3.0
    clicked = False
    while time.monotonic() < deadline:
        time.sleep(0.5)
        if page.has_element(TAG_TOPIC_CONTAINER):
            item_selector = f"{TAG_TOPIC_CONTAINER} {TAG_FIRST_ITEM}"
            if page.has_element(item_selector):
                page.click_element(item_selector)
                clicked = True
                break
    if not clicked:
        page.evaluate("document.execCommand('insertText', false, ' ');")
    time.sleep(0.8)


def _set_schedule_publish(page: Page, schedule_time: str) -> None:
    from datetime import datetime
    try:
        dt = datetime.fromisoformat(schedule_time)
    except ValueError as e:
        raise PublishError(f"定时发布时间格式错误: {e}") from e
    page.click_element(SCHEDULE_SWITCH)
    from .human import sleep_random
    sleep_random(800, 1200)
    datetime_str = dt.strftime("%Y-%m-%d %H:%M")
    fill_text_via_clipboard(page, DATETIME_INPUT, datetime_str)
    sleep_random(500, 800)


def _set_visibility(page: Page, visibility: str) -> None:
    if not visibility or visibility == "公开可见":
        return
    supported = {"仅自己可见", "仅互关好友可见"}
    if visibility not in supported:
        raise PublishError(f"不支持的可见范围: {visibility}")
    page.click_element(VISIBILITY_DROPDOWN)
    time.sleep(0.5)
    clicked = page.evaluate(f"""
        (() => {{
            const opts = document.querySelectorAll({json.dumps(VISIBILITY_OPTIONS)});
            for (const opt of opts) {{
                if (opt.textContent.includes({json.dumps(visibility)})) {{
                    opt.click();
                    return true;
                }}
            }}
            return false;
        }})()
    """)
    if not clicked:
        raise PublishError(f"未找到可见范围选项: {visibility}")
    time.sleep(0.2)


def _set_original(page: Page) -> None:
    result = page.evaluate(f"""
        (() => {{
            const cards = document.querySelectorAll({json.dumps(ORIGINAL_SWITCH_CARD)});
            for (const card of cards) {{
                if (!card.textContent.includes('原创声明')) continue;
                const sw = card.querySelector({json.dumps(ORIGINAL_SWITCH)});
                if (!sw) continue;
                const input = sw.querySelector('input[type="checkbox"]');
                if (input && input.checked) return 'already_on';
                sw.click();
                return 'clicked';
            }}
            return 'not_found';
        }})()
    """)
    if result == "already_on":
        return
    if result == "not_found":
        raise PublishError("未找到原创声明选项")
    time.sleep(0.5)
    _confirm_original_declaration(page)


def _confirm_original_declaration(page: Page) -> None:
    time.sleep(0.8)
    page.evaluate("""
        (() => {
            const footers = document.querySelectorAll('div.footer');
            for (const footer of footers) {
                if (!footer.textContent.includes('原创声明须知')) continue;
                const cb = footer.querySelector('div.d-checkbox input[type="checkbox"]');
                if (cb && !cb.checked) cb.click();
                return;
            }
        })()
    """)
    time.sleep(0.5)
    result = page.evaluate("""
        (() => {
            const footers = document.querySelectorAll('div.footer');
            for (const footer of footers) {
                if (!footer.textContent.includes('声明原创')) continue;
                const btn = footer.querySelector('button.custom-button');
                if (btn) {
                    if (btn.classList.contains('disabled') || btn.disabled) {
                        const cb = footer.querySelector('div.d-checkbox input[type="checkbox"]');
                        if (cb && !cb.checked) cb.click();
                        return 'button_disabled';
                    }
                    btn.click();
                    return 'clicked';
                }
            }
            return 'button_not_found';
        })()
    """)
    if result == "button_not_found":
        raise PublishError("未找到声明原创按钮")
    if result == "button_disabled":
        raise PublishError("声明原创按钮仍处于禁用状态")
    time.sleep(0.3)
