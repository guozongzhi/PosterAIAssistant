import httpx
import logging
from typing import Dict, Any, Optional
from app.config import settings

logger = logging.getLogger(__name__)

class MCPServerClient:
    """
    与本地运行的 xiaohongshu-mcp 服务(HTTP)进行通信。
    该模块为基于 HTTP 的快速 RPC 调用代理。
    """
    def __init__(self):
        # 默认 endpoint: http://localhost:18060/mcp/messages 或直接 /v1/tools/call
        self.base_url = settings.XHS_MCP_URL

    async def call_tool(self, tool_name: str, arguments: dict) -> Dict[str, Any]:
        """
        根据 MCP 协议，通过 HTTP 向小红书的 mcp-server 发送 tool_call
        注意：实际 mcp 规范推荐 SSE 建立长链接，但如果该服务支持基础 HTTP POST，可封装如下。
        以下为兼容该 tmp_xiaohongshu_mcp 的简易抽象调用方式。实际需根据 tmp_xiaohongshu_mcp 
        暴露的具体 HTTP JSON-RPC 或 REST API 微调 url 和 payload：
        """
        payload = {
            "jsonrpc": "2.0",
            "method": "tools/call",
            "params": {
                "name": tool_name,
                "arguments": arguments
            },
            "id": 1
        }
        
        async with httpx.AsyncClient() as client:
            try:
                # 假设它监听 / 即可处理 JSON-RPC 2.0 (MCP HTTP Transport)
                response = await client.post(
                    self.base_url, 
                    json=payload,
                    timeout=30.0
                )
                response.raise_for_status()
                data = response.json()
                
                if "error" in data:
                    logger.error(f"MCP Tool Call Error [{tool_name}]: {data['error']}")
                    raise Exception(data["error"]["message"])
                    
                # MCP 规范的返回结果在 result.content 数组中
                result = data.get("result", {})
                if "content" in result and len(result["content"]) > 0:
                    # 一般情况返回的都是带 text 类型的 content
                    return {"data": result["content"][0]["text"]}
                return {"data": None}
                
            except httpx.RequestError as e:
                logger.error(f"Failed to connect to MCP Server at {self.base_url}: {e}")
                raise Exception(f"MCP Server connection failed: {e}")

mcp_client = MCPServerClient()
