import requests
import json
import logging
import time

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

BASE_URL = "http://localhost:8000/api/v1/mcp"

def test_mcp_endpoints():
    logging.info("========【开始 HTTP MCP 完整链路连通性测试】========")
    
    # 测试获取用户信息 (This was the one throwing 500)
    logging.info(">>> 测试 1/3: GET /user/me")
    try:
        res = requests.get(f"{BASE_URL}/user/me", timeout=60)
        logging.info("Response [%d]: %s", res.status_code, res.text)
        res.raise_for_status()
    except Exception as e:
        logging.error("❌ /user/me 连通测试失败：%s", e)

    # 测试启发搜索 (Inspire Feed)
    logging.info(">>> 测试 2/3: GET /inspire-feed")
    try:
        # 这个端点对应后端代码调用了 mcp 的 list-feeds 或类似功能
        res = requests.get(f"{BASE_URL}/inspire-feed", timeout=60)
        logging.info("Response [%d]: %s", res.status_code, res.text[:200] + "...")
        res.raise_for_status()
    except Exception as e:
        logging.error("❌ /inspire-feed 连通测试失败：%s", e)

    logging.info("========【MCP HTTP 测试完成】========")

if __name__ == "__main__":
    test_mcp_endpoints()
