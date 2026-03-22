import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.config import settings
from app.services.ai_service import ai_service

logger = logging.getLogger("app.routers.config")

router = APIRouter(prefix="/api/v1/config", tags=["Config"])


class TestModelRequest(BaseModel):
    domain: str  # copywriting / podcast / video / image / llm

class SaveModelRequest(BaseModel):
    domain: str
    provider: str
    api_endpoint: str
    api_key: str
    model: str
    temperature: float
    max_tokens: int


@router.get("/models")
async def get_model_configs():
    """
    返回所有领域的模型配置摘要（脱敏，不含 API Key 明文）。
    前端可用此接口初始化全局模型状态。
    """
    logger.info("前端请求获取全域模型配置摘要")
    return {
        "status": "ok",
        "data": settings.get_all_domain_configs_summary(),
    }


@router.post("/models/test")
async def test_model_connection(req: TestModelRequest):
    """
    测试指定领域的模型连通性。
    发送极短的 ping 请求验证 API Key / Endpoint 是否可达。
    """
    valid_domains = ["copywriting", "podcast", "video", "image", "llm"]
    if req.domain not in valid_domains:
        raise HTTPException(status_code=400, detail=f"无效的领域: {req.domain}，支持: {valid_domains}")

    logger.info("模型连通性测试请求 [domain=%s]", req.domain)
    result = await ai_service.test_connection(req.domain)
    return {"status": "ok" if result["success"] else "error", "data": result}

@router.post("/models/save")
async def save_model_config(req: SaveModelRequest):
    """
    保存前端传递的模型配置，写入 .env 文件并热重载到内存中。
    """
    valid_domains = ["copywriting", "podcast", "video", "image", "llm"]
    if req.domain not in valid_domains:
        raise HTTPException(status_code=400, detail=f"无效的领域: {req.domain}")

    prefix_map = {
        "copywriting": "COPYWRITING",
        "podcast": "PODCAST",
        "video": "VIDEO",
        "image": "IMAGE_AI",
        "llm": "LLM",
    }
    prefix = prefix_map[req.domain]

    import dotenv
    import os
    env_file = os.path.join(os.getcwd(), ".env")
    if not os.path.exists(env_file):
        open(env_file, "a").close()

    updates = {
        f"{prefix}_PROVIDER": req.provider,
        f"{prefix}_API_ENDPOINT": req.api_endpoint,
        f"{prefix}_API_KEY": req.api_key,
        f"{prefix}_MODEL": req.model,
        f"{prefix}_TEMPERATURE": str(req.temperature),
        f"{prefix}_MAX_TOKENS": str(req.max_tokens),
    }

    # 1. 写入本地 .env 进行持久化
    for k, v in updates.items():
        dotenv.set_key(env_file, k, v)
        
        # 2. 同步覆盖内存中的 settings 设置 (热更新)
        if hasattr(settings, k):
            if k.endswith("TEMPERATURE"):
                setattr(settings, k, float(v))
            elif k.endswith("MAX_TOKENS"):
                setattr(settings, k, int(v))
            else:
                setattr(settings, k, v)

    logger.info("保存并热重载配置完成: domain=%s, provider=%s, model=%s", req.domain, req.provider, req.model)
    return {"status": "ok", "message": "配置已保存并且热重载成功", "data": req.model_dump()}
