import json
import redis.asyncio as redis
from fastapi import APIRouter, HTTPException
from app.models.schemas import BaseResponse, MCPFeedItem, ReplicatePostRequest
from app.services.mcp_client import mcp_client
from app.services.ai_service import ai_service
from app.config import settings

router = APIRouter(prefix="/api/v1/mcp", tags=["MCP"])

# 初始化 Redis 客户端池
redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)

@router.get("/inspire-feed", response_model=BaseResponse)
async def mock_inspire_feed(category: str = "全部"):
    """
    通过调用小红书 MCP list_feeds 工具获取热帖。
    支持 Redis 缓存（缓存 30 分钟）以降低请求频率。
    """
    cache_key = f"mcp:feed:{category}"
    try:
        cached_data = await redis_client.get(cache_key)
        if cached_data:
            return BaseResponse(data=json.loads(cached_data))
            
        # 请求真实 MCP Server
        resp = await mcp_client.call_tool("list_feeds", {})
        data_text = resp.get("data")
        
        if not data_text:
            return BaseResponse(data=[])
            
        try:
            parsed = json.loads(data_text)
            # 设置 30 分钟缓存
            await redis_client.setex(cache_key, 1800, json.dumps(parsed))
            return BaseResponse(data=parsed)
        except json.JSONDecodeError:
            return BaseResponse(data={"raw_text": data_text})
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/replicate", response_model=BaseResponse)
async def mock_replicate_post(req: ReplicatePostRequest):
    """
    内容的解析接口：先由 mcp 抓取图文结构，送给 AI 服务进行拆解，随后产出爆款翻写。
    """
    try:
        # 1. 抓取原贴
        resp = await mcp_client.call_tool("get_feed_detail", {"url": req.url_or_id})
        raw_feed_text = resp.get("data")
        
        if not raw_feed_text:
            raise HTTPException(status_code=400, detail="Failed to fetch feed details from MCP")
            
        # 2. 调用大模型拆解并重构
        sys_prompt = "你是一个小红书内容爆款分析拆解专家。你将收到一篇热门笔记的图文详情，请将其拆解为多个核心结构区块（引入/卖点/结论），然后再根据用户要求的侧重方向生成一篇相同模板逻辑但具有差异化内容的新文案。要求以纯 JSON 形式返回结果。"
        user_prompt = f"【原帖内容】\\n{raw_feed_text}\\n\\n【侧重方向】：{req.focus_aspect}\\n请以以下 JSON 形式输出：\\n{{\"original_summary\": \"概述\", \"analyzed_structure\": [\"段落1逻辑\"], \"replicated_text\": \"重构的正文\"}}"
        
        # 默认回退 provider 配置
        provider = "claude" if settings.ANTHROPIC_API_KEY else ("openai" if settings.OPENAI_API_KEY else "claude")
        
        ai_resp = await ai_service.generate_text(sys_prompt, user_prompt, provider=provider)
        clean_json = ai_resp.replace("```json", "").replace("```", "").strip()
        analysis_data = json.loads(clean_json)
        
        # 在返回的 payload 里附赠真实的原文用于双面对比
        analysis_data["original_text"] = raw_feed_text[:1000] # 截断传输
        
        return BaseResponse(data=analysis_data)
        
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="LLM response struct decode failed in replication.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
