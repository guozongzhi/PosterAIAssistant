import os
import sys

from xhs.cdp import Browser
from xhs.urls import make_search_url
from chrome_launcher import ensure_chrome

def main():
    ensure_chrome(port=9222, headless=True)
    browser = Browser(port=9222)
    # 强制连结
    browser.connect()
    page = browser.get_existing_page()
    if not page:
        page = browser.get_or_create_page()
    
    page.navigate(make_search_url("风景"))
    page.wait_for_load()
    import time
    time.sleep(3)
    
    html = page.evaluate("document.body.innerHTML.substring(0, 1000)")
    state_keys = page.evaluate("Object.keys(window.__INITIAL_STATE__ || {})")
    search_keys = page.evaluate("window.__INITIAL_STATE__ ? Object.keys(window.__INITIAL_STATE__.search || {}) : null")
    feeds = page.evaluate("""
        (() => {
            if (window.__INITIAL_STATE__ && window.__INITIAL_STATE__.search && window.__INITIAL_STATE__.search.feeds) {
                return Object.keys(window.__INITIAL_STATE__.search.feeds);
            }
            return null;
        })()
    """)
    
    print(f"STATE KEYS: {state_keys}")
    print(f"SEARCH KEYS: {search_keys}")
    print(f"FEEDS INFO: {feeds}")
    print(f"HTML Preview: {html}")
    
    print(page.url)

if __name__ == "__main__":
    main()
