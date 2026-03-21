from fastapi import APIRouter, HTTPException
from app.models.schemas import TaskStatusResponse
# from app.tasks.celery_app import celery_app

router = APIRouter(prefix="/api/v1/tasks", tags=["Tasks"])

@router.get("/{task_id}", response_model=TaskStatusResponse)
async def get_task_status(task_id: str):
    """
    通用轮询接口。前端根据长耗时合成下发的 task_id 定期来拉取进度。
    真实实现中由于接管至 celery:
    task = celery_app.AsyncResult(task_id)
    return {
        "task_id": task_id,
        "status": task.status.lower(),
        "progress": task.info.get("progress", 0) if task.info else 0,
        "result": task.result if task.successful() else None
    }
    """
    # 当前 Mock 实现：直接返回完成态以协助前端打通状态机联调
    return TaskStatusResponse(
        task_id=task_id, 
        status="completed", 
        progress=100, 
        result={"mock_url": f"https://mock-generation-url.com/{task_id}.mp4"}
    )
