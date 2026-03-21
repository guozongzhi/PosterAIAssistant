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
