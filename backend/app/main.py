import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.logging_config import setup_logging
from app.middleware import RequestLoggerMiddleware

# 在所有模块导入前初始化日志系统
setup_logging()

logger = logging.getLogger("app.main")

app = FastAPI(
    title="Poster AI Assistant API",
    description="Backend for Xiaohongshu AI Content Creator",
    version="1.0.0"
)

# ─── 中间件注册（注意：后注册的先执行）───
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RequestLoggerMiddleware)

@app.get("/api/v1/health")
async def health_check():
    return {"status": "ok", "message": "Backend is running smoothly."}

# 统一注册所有业务路由
from app.routers import ALL_ROUTERS

for router in ALL_ROUTERS:
    app.include_router(router)

logger.info("Poster AI Assistant 后端启动完毕，已注册 %d 个路由模块", len(ALL_ROUTERS))
