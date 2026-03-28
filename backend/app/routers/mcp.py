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

@router.get("/user/me", response_model=BaseResponse)
async def get_my_profile():
    """
    获取我的小红书个人信息。
    """
    try:
        resp = await mcp_client.call_tool("get_my_profile", {})
        data_text = resp.get("data", "{}")
        return BaseResponse(data=json.loads(data_text))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/user/logout", response_model=BaseResponse)
async def logout():
    """
    退出登录，清理所有会话。
    """
    try:
        resp = await mcp_client.call_tool("user_logout", {})
        return BaseResponse(message="已退出登录")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/user/sync", response_model=BaseResponse)
async def sync_profile():
    """
    手动同步并获取最新的个人信息。
    """
    try:
        resp = await mcp_client.call_tool("user_sync", {})
        data_text = resp.get("data", "{}")
        # 提取提示文字中的 JSON? 不，handleSync 返回的是 text
        # 我们这里重新请求一次 get_my_profile 来确保前端拿到最新的 data
        profile_resp = await mcp_client.call_tool("get_my_profile", {})
        profile_data = profile_resp.get("data", "{}")
        return BaseResponse(data=json.loads(profile_data), message="同步成功")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/login/status", response_model=BaseResponse)
async def check_login_status():
    """
    检查小红书登录状态。
    """
    try:
        resp = await mcp_client.call_tool("check_login_status", {})
        data_text = resp.get("data")
        return BaseResponse(data=json.loads(data_text))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/login/qrcode", response_model=BaseResponse)
async def get_login_qrcode():
    """
    获取登录二维码。
    """
    try:
        resp = await mcp_client.call_tool("get_login_qrcode", {})
        data_text = resp.get("data")
        return BaseResponse(data=json.loads(data_text))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/login/cookies", response_model=BaseResponse)
async def import_cookies(body: dict):
    """
    手动导入 Cookie 字符串完成登录。
    接收 { "cookie_string": "key1=val1; key2=val2; ..." }
    """
    import httpx
    cookie_string = body.get("cookie_string", "")
    if not cookie_string:
        raise HTTPException(status_code=400, detail="cookie_string 不能为空")
    
    base_url = settings.XHS_MCP_URL.replace("/mcp", "").rstrip("/")
    url = f"{base_url}/api/v1/login/cookies"
    
    try:
        async with httpx.AsyncClient(trust_env=False) as client:
            resp = await client.post(url, json={"cookie_string": cookie_string}, timeout=15.0)
            if resp.status_code >= 400:
                try:
                    err_info = resp.json()
                    err_msg = err_info.get("error", err_info.get("message", resp.text))
                except Exception:
                    err_msg = resp.text
                
                # 特殊兼容: 如果明确包含 "数量过少", 做柔和处理或直接抛给前端展示
                raise HTTPException(status_code=resp.status_code, detail=f"底层认证反馈: {err_msg}")
            
            data = resp.json()
            return BaseResponse(data=data.get("data"), message="Cookie 导入成功")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/login/send-code", response_model=BaseResponse)
async def send_login_code(body: dict):
    """
    发送手机验证码（登录第一步）。
    接收 { "phone": "13800138000" }
    """
    import httpx
    phone = body.get("phone", "").strip()
    if not phone:
        raise HTTPException(status_code=400, detail="手机号不能为空")
    
    base_url = settings.XHS_MCP_URL.replace("/mcp", "").rstrip("/")
    url = f"{base_url}/api/v1/login/send-code"
    
    try:
        async with httpx.AsyncClient(trust_env=False) as client:
            resp = await client.post(url, json={"phone": phone}, timeout=30.0)
            data = resp.json()
            result = data.get("data", {})
            
            # CLI send-code 成功时返回 {status: "code_sent", ...}
            # 已登录时返回 {logged_in: true, ...}
            is_ok = (
                result.get("status") == "code_sent" or 
                result.get("logged_in") == True or
                result.get("success") == True
            )
            if is_ok:
                return BaseResponse(data=result, message=result.get("message", "验证码已发送"))
            else:
                return BaseResponse(
                    code=400,
                    data=result,
                    message=result.get("error", result.get("message", "发送验证码失败"))
                )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/login/verify-code", response_model=BaseResponse)
async def verify_login_code(body: dict):
    """
    提交验证码完成登录（登录第二步）。
    接收 { "code": "123456" }
    """
    import httpx
    code = body.get("code", "").strip()
    if not code:
        raise HTTPException(status_code=400, detail="验证码不能为空")
    
    base_url = settings.XHS_MCP_URL.replace("/mcp", "").rstrip("/")
    url = f"{base_url}/api/v1/login/verify-code"
    
    try:
        async with httpx.AsyncClient(trust_env=False) as client:
            resp = await client.post(url, json={"code": code}, timeout=30.0)
            data = resp.json()
            result = data.get("data", {})
            
            # CLI verify-code 成功时返回 {logged_in: true, message: "登录成功"}
            is_ok = (
                result.get("logged_in") == True or
                result.get("success") == True
            )
            if is_ok:
                return BaseResponse(data=result, message="登录成功")
            else:
                return BaseResponse(
                    code=400,
                    data=result, 
                    message=result.get("error", result.get("message", "验证码校验失败"))
                )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


import time
import asyncio

_mem_cache = {}
_mem_locks = {}

@router.get("/inspire-feed", response_model=BaseResponse)
async def mock_inspire_feed(category: str = "全部"):
    """
    通过调用小红书 MCP list_feeds 工具获取热帖。
    支持 Redis 缓存（缓存 30 分钟）以降低请求频率。若 Redis 离线则降级至本地内存缓存，并带锁抑制高并发毛刺。
    返回规范化的 MCPFeedItem 数组，前端可直接使用。
    """
    cache_key = f"mcp:feed:normalized:{category}"
    
    if cache_key not in _mem_locks:
        _mem_locks[cache_key] = asyncio.Lock()
        
    try:
        async with _mem_locks[cache_key]:
            # 1. 优先校验内存缓存（TTL 15min）
            if cache_key in _mem_cache:
                ttl, mem_data = _mem_cache[cache_key]
                if time.time() < ttl:
                    return BaseResponse(data=mem_data)
                    
            # 2. 尝试读取 Redis 缓存
            cached_data = None
            try:
                cached_data = await redis_client.get(cache_key)
            except Exception as redis_err:
                import logging
                logging.getLogger(__name__).warning(f"Redis 连接失败，降级使用内存缓存: {redis_err}")
                
            if cached_data:
                parsed_data = json.loads(cached_data)
                _mem_cache[cache_key] = (time.time() + 900, parsed_data)
                return BaseResponse(data=parsed_data)
                
            # 3. 缓存穿透：请求真实 MCP Server
            resp = await mcp_client.call_tool("list_feeds", {"category": category})
            data_text = resp.get("data")
            
            if not data_text:
                return BaseResponse(data=[])
                
            try:
                parsed = json.loads(data_text)
                
                # 检测底层 CLI 是否返回了错误（如 CDP 连接失败）
                if isinstance(parsed, dict) and "error" in parsed:
                    raise HTTPException(
                        status_code=502,
                        detail=f"底层数据抓取失败: {parsed['error']}"
                    )
                
                # 规范化：将嵌套的 noteCard 结构展平为前端可用的数组
                raw_feeds = []
                if isinstance(parsed, dict) and "feeds" in parsed:
                    raw_feeds = parsed["feeds"]
                elif isinstance(parsed, list):
                    raw_feeds = parsed
                
                normalized = []
                for item in raw_feeds:
                    # 兼容两种结构：嵌套 noteCard 或扁平结构
                    note = item.get("noteCard") or item
                    user = note.get("user", {})
                    interact = note.get("interactInfo", {})
                    
                    # cover 可能是字典 {urlDefault: ...} 或直接的 URL 字符串
                    raw_cover = note.get("cover", "")
                    if isinstance(raw_cover, dict):
                        cover_url = raw_cover.get("urlDefault", raw_cover.get("urlPre", ""))
                    else:
                        cover_url = str(raw_cover) if raw_cover else ""
                    
                    liked_str = str(interact.get("likedCount", "0")).lower()
                    likes = 0
                    if "w" in liked_str or "万" in liked_str:
                        num_str = liked_str.replace("w", "").replace("万", "").replace("+", "").strip()
                        try:
                            likes = int(float(num_str) * 10000)
                        except ValueError:
                            pass
                    else:
                        num_str = liked_str.replace("+", "").strip()
                        try:
                            likes = int(num_str)
                        except ValueError:
                            pass
                    
                    normalized.append({
                        "feed_id": item.get("id", ""),
                        "xsec_token": item.get("xsecToken", ""),
                        "title": note.get("displayTitle", ""),
                        "cover_url": cover_url,
                        "author_name": user.get("nickname", user.get("nickName", "")),
                        "author_avatar": user.get("avatar", ""),
                        "likes": likes,
                        "note_type": note.get("type", "normal"),
                    })
                
                sorted_normalized = sorted(normalized, key=lambda x: x["likes"], reverse=True)
                
                # 写入 Redis 及本地内存缓存
                cache_json = json.dumps(sorted_normalized)
                _mem_cache[cache_key] = (time.time() + 900, sorted_normalized)
                try:
                    await redis_client.setex(cache_key, 1800, cache_json)
                except Exception:
                    pass
                    
                return BaseResponse(data=sorted_normalized)
                
            except json.JSONDecodeError:
                return BaseResponse(data=[])
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/search", response_model=BaseResponse)
async def search_feeds(keyword: str):
    """
    搜索小红书笔记。
    """
    try:
        resp = await mcp_client.call_tool("search_feeds", {"keyword": keyword})
        data_text = resp.get("data")
        if not data_text:
            return BaseResponse(data=[])
        return BaseResponse(data=json.loads(data_text))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/replicate", response_model=BaseResponse)
async def mock_replicate_post(req: ReplicatePostRequest):
    """
    内容的解析接口：先由 mcp 抓取图文结构，送给 AI 服务进行拆解，随后产出爆款翻写。
    """
    try:
        # 1. 解析 URL 提取 feed_id 和 xsec_token
        url_or_id = req.url_or_id
        feed_id = ""
        xsec_token = ""
        
        if "xiaohongshu.com" in url_or_id:
            from urllib.parse import urlparse, parse_qs
            parsed = urlparse(url_or_id)
            # 路径通常是 /explore/ID 或 /discovery/item/ID
            path_parts = parsed.path.strip("/").split("/")
            if len(path_parts) >= 2:
                feed_id = path_parts[-1]
            
            # 获取 token
            query_params = parse_qs(parsed.query)
            token_list = query_params.get("xsec_token")
            if token_list:
                xsec_token = token_list[0]
        else:
            # 假设直接传入的是 ID
            feed_id = url_or_id
            
        if not feed_id:
            raise HTTPException(status_code=400, detail="Invalid Xiaohongshu URL or ID")
            
        # 2. 抓取原贴
        mcp_args = {
            "feed_id": feed_id,
            "xsec_token": xsec_token,
            "load_all_comments": False
        }
        resp = await mcp_client.call_tool("get_feed_detail", mcp_args)
        data_text = resp.get("data")
        
        if not data_text:
            raise HTTPException(status_code=400, detail="Failed to fetch feed details from MCP")
            
        parsed_feed = json.loads(data_text)
        # 获取内容文本，这里取决于 MCP 返回的结构
        # 假设返回的是 GetFeedDetailResponse，其中包含 Note 详情
        raw_feed_content = json.dumps(parsed_feed, ensure_ascii=False)
        sys_prompt = "你是一个小红书内容爆款分析拆解专家。你将收到一篇热门笔记的图文详情，请将其拆解为多个核心结构区块（引入/卖点/结论），然后再根据用户要求的侧重方向生成一篇相同模板逻辑但具有差异化内容的新文案。要求以纯 JSON 形式返回结果。"
        user_prompt = f"【原帖内容】\\n{raw_feed_content}\\n\\n【侧重方向】：{req.focus_aspect}\\n请以以下 JSON 形式输出：\\n{{\"original_summary\": \"概述\", \"analyzed_structure\": [\"段落1逻辑\"], \"replicated_text\": \"重构的正文\"}}"
        
        # 默认回退 provider 配置
        provider = "claude" if settings.ANTHROPIC_API_KEY else ("openai" if settings.OPENAI_API_KEY else "claude")
        
        ai_resp = await ai_service.generate_text(sys_prompt, user_prompt, provider=provider)
        clean_json = ai_resp.replace("```json", "").replace("```", "").strip()
        analysis_data = json.loads(clean_json)
        
        # 在返回的 payload 里附赠真实的原文用于双面对比
        analysis_data["original_text"] = str(raw_feed_content)[:1000] # 强制转换以消除 Lint 歧义
        
        return BaseResponse(data=analysis_data)
        
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="LLM response struct decode failed in replication.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
