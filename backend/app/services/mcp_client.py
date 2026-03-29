import httpx
import logging
import json
import asyncio
from typing import Dict, Any, Optional
from app.config import settings

logger = logging.getLogger(__name__)

class MCPServerClient:
    """
    与本地运行的 xiaohongshu-mcp 服务进行通信。
    改为直接使用其 REST API 接口，避开 MCP JSON-RPC 握手初始化的时序限制。
    """
    def __init__(self):
        # 默认基础路径，如 http://xiaohongshu-mcp:18060
        # 移除 URL 结尾的 /mcp 以便拼接 /api/v1/
        self.base_url = settings.XHS_MCP_URL.replace("/mcp", "").rstrip("/")

    async def call_tool(self, tool_name: str, arguments: dict) -> Dict[str, Any]:
        """
        映射 MCP Tool 名称到 REST API 端点。
        """
        # 工具名与 REST 路径的映射
        mapping = {
            "list_feeds": {"method": "GET", "path": "/api/v1/{platform}/feeds/list"},
            "get_feed_detail": {"method": "POST", "path": "/api/v1/{platform}/feeds/detail"},
            "search_feeds": {"method": "POST", "path": "/api/v1/{platform}/feeds/search"},
            "publish_content": {"method": "POST", "path": "/api/v1/{platform}/publish"},
            "publish_video": {"method": "POST", "path": "/api/v1/{platform}/publish_video"},
            "check_login_status": {"method": "GET", "path": "/api/v1/{platform}/login/status"},
            "get_login_qrcode": {"method": "GET", "path": "/api/v1/{platform}/login/qrcode"},
            "get_my_profile": {"method": "GET", "path": "/api/v1/{platform}/user/me"},
            "user_logout": {"method": "POST", "path": "/api/v1/{platform}/user/logout"},
            "user_sync": {"method": "POST", "path": "/api/v1/{platform}/user/sync"},
        }
        
        if tool_name not in mapping:
            logger.error(f"Unmapped tool: {tool_name}")
            raise Exception(f"Tool {tool_name} is not mapped to a REST endpoint")
            
        cfg = mapping[tool_name]
        platform = arguments.get("platform", "xhs")
        # 移除 platform, 它已经体现在了 URL 中，不应传给某些不支持额外参数的后端
        # 如果需要传 platform，取决于后端的实际接口是否接受。这里后端 mcp_server 已经把它作为 path param 拿到了。
        safe_arguments = {k: v for k, v in arguments.items() if k != "platform"}

        path = cfg['path'].replace("{platform}", platform)
        url = f"{self.base_url}{path}"
        
        async with httpx.AsyncClient(trust_env=False) as client:
            max_retries = 3
            for attempt in range(max_retries):
                try:
                    if cfg["method"] == "GET":
                        # GET 请求将 arguments 作为 query params
                        response = await client.get(url, params=safe_arguments, timeout=300.0)
                    else:
                        # POST 请求将 arguments 作为 JSON body
                        response = await client.post(url, json=safe_arguments, timeout=300.0)
                    
                    response.raise_for_status()
                    data = response.json()
                    
                    # 为了保持接口兼容性，将结果包装在 data text 中
                    # 原始代码期待 json.loads(resp.get("data"))
                    result_data = data.get("data") or data
                    
                    return {"data": json.dumps(result_data, ensure_ascii=False)}
                    
                except httpx.RequestError as e:
                    if attempt < max_retries - 1:
                        logger.warning(f"MCP API Connection failed, retrying ({attempt + 1}/{max_retries})... Error: {e}")
                        await asyncio.sleep(1.5)
                        continue
                    logger.error(f"Failed to connect to MCP REST API at {url}: {e}")
                    raise Exception(f"MCP API connection failed: {e}")
                except httpx.HTTPStatusError as e:
                    if e.response.status_code >= 500 and attempt < max_retries - 1:
                        logger.warning(f"MCP API HTTP {e.response.status_code}, retrying ({attempt + 1}/{max_retries})...")
                        await asyncio.sleep(1.5)
                        continue
                    error_msg = e.response.text
                    try:
                        # 尝试解析 JSON 错误体
                        err_json = e.response.json()
                        if "error" in err_json:
                            error_msg = err_json["error"]
                        elif "message" in err_json:
                            error_msg = err_json["message"]
                    except Exception:
                        pass
                    logger.error(f"MCP API Error response [{e.response.status_code}]: {error_msg}")
                    raise Exception(f"MCP API error: {error_msg}")

mcp_client = MCPServerClient()
