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

    import json
    import os
    
    # 保存到项目根目录的 user_config（而非 backend/user_config），与加载路径保持一致
    config_dir = os.path.join(os.getcwd(), "..", "user_config")
    config_dir = os.path.normpath(config_dir)
    if not os.path.exists(config_dir):
        os.makedirs(config_dir, exist_ok=True)
        
    config_path = os.path.join(config_dir, "models.json")
    
    # 1. 读取现有配置（如果存在）
    current_config = {}
    if os.path.exists(config_path):
        try:
            with open(config_path, "r", encoding="utf-8") as f:
                current_config = json.load(f)
            logger.info("已成功读取现有配置，共 %d 项", len(current_config))
        except Exception as e:
            logger.error("读取现有配置 (models.json) 失败: %s", str(e))

    # 2. 准备更新项
    updates = {
        f"{prefix}_PROVIDER": req.provider,
        f"{prefix}_API_ENDPOINT": req.api_endpoint,
        f"{prefix}_API_KEY": req.api_key,
        f"{prefix}_MODEL": req.model,
        f"{prefix}_TEMPERATURE": req.temperature,
        f"{prefix}_MAX_TOKENS": req.max_tokens,
    }

    # 3. 合并并保存到 JSON
    current_config.update(updates)
    try:
        logger.info("准备写入配置到: %s", config_path)
        with open(config_path, "w", encoding="utf-8") as f:
            json.dump(current_config, f, indent=2, ensure_ascii=False)
        logger.info("物理文件写入成功")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"保存配置文件失败: {str(e)}")

    # 4. 同步覆盖内存中的 settings 设置 (热更新)
    for k, v in updates.items():
        if hasattr(settings, k):
            setattr(settings, k, v)

    logger.info("保存并热重载配置完成: domain=%s, provider=%s, model=%s", req.domain, req.provider, req.model)
    return {"status": "ok", "message": "配置已保存并且热重载成功", "data": req.model_dump()}
