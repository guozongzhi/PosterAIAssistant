from fastapi import APIRouter, HTTPException
from app.models.schemas import BaseResponse, PodcastGenerateRequest, VideoScriptRequest, TaskStatusResponse
import uuid

podcast_router = APIRouter(prefix="/api/v1/podcast", tags=["Podcast"])
script_router = APIRouter(prefix="/api/v1/video-script", tags=["VideoScript"])

@podcast_router.post("/generate", response_model=TaskStatusResponse)
async def generate_podcast(req: PodcastGenerateRequest):
    """
    提交播客生成请求。实际应异步丢入 Celery，因为 TTS 耗时较长。
    当前返回 Mock Task ID 用于测试前端轮询逻辑。
    """
    task_id = f"pd_{uuid.uuid4().hex[:8]}"
    # TODO: celery_app.send_task("generate_podcast_task", args=[req.dict()], task_id=task_id)
    return TaskStatusResponse(task_id=task_id, status="processing", progress=0)


@script_router.post("/generate", response_model=TaskStatusResponse)
async def generate_video_script(req: VideoScriptRequest):
    """
    提交视频脚本分镜拆解任务。
    """
    task_id = f"vs_{uuid.uuid4().hex[:8]}"
    return TaskStatusResponse(task_id=task_id, status="processing", progress=0)
