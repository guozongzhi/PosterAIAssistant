from celery import Celery
from app.config import settings
import logging

logger = logging.getLogger(__name__)

# 初始化 Celery
celery_app = Celery(
    "poster_ai_tasks",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Shanghai",
    enable_utc=True,
)

# 注册具体的耗时业务 Task 模块 (后续创建)
celery_app.autodiscover_tasks(['app.tasks'])
