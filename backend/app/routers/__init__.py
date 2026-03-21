"""
路由注册中心

统一导出所有业务路由模块，便于 main.py 一行式批量注册。
"""
from app.routers.content import router as content_router
from app.routers.mcp import router as mcp_router
from app.routers.image import router as image_router
from app.routers.config import router as config_router
from app.routers.media import router as media_router
from app.routers.book_blog import book_router, blog_router
from app.routers.podcast_script import podcast_router, script_router
from app.routers.tasks import router as tasks_router
from app.routers.digital_human import router as digital_human_router

# 所有路由按业务域排列，一次性注册
ALL_ROUTERS = [
    content_router,
    mcp_router,
    image_router,
    config_router,
    media_router,
    book_router,
    blog_router,
    podcast_router,
    script_router,
    digital_human_router,
    tasks_router,
]
