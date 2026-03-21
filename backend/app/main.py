from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Poster AI Assistant API",
    description="Backend for Xiaohongshu AI Content Creator",
    version="1.0.0"
)

# 配置 CORS，允许 Next.js 前端访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/v1/health")
async def health_check():
    return {"status": "ok", "message": "Backend is running smoothly."}

# 统一注册所有业务路由
from app.routers import ALL_ROUTERS

for router in ALL_ROUTERS:
    app.include_router(router)
