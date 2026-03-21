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

# 后续将在此处包含各个业务路由 (include_router)
from app.routers import content, mcp, image, config, media, book_blog

app.include_router(content.router)
app.include_router(mcp.router)
app.include_router(image.router)
app.include_router(config.router)
app.include_router(media.router)
app.include_router(book_blog.book_router)
app.include_router(book_blog.blog_router)

# 阶段四：复杂异步生成管线与任务轮询
from app.routers import podcast_script, tasks, digital_human
app.include_router(podcast_script.podcast_router)
app.include_router(podcast_script.script_router)
app.include_router(digital_human.router)
app.include_router(tasks.router)
