from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from app.models.schemas import BaseResponse, TaskStatusResponse
from app.services.media_service import media_service
from app.services.ai_service import ai_service
import uuid

router = APIRouter(prefix="/api/v1/media", tags=["Media"])

@router.post("/video-to-note", response_model=BaseResponse)
async def process_video_to_note(video_file: UploadFile = File(...), style: str = Form("干货总结")):
    """
    接收用户视频，调用 Whisper 转译音频，随后让大模型生成图文笔记。
    当前作为同步返回实现（如果视频大应转入 Celery）。
    """
    try:
        content_bytes = await video_file.read()
        
        # 1. 语音转文字
        transcript = await media_service.transcribe_audio(content_bytes, video_file.filename)
        
        # 2. 调用大模型重构
        sys_prompt = "你是一个专业的新媒体编辑。负责把长篇的音视频口语字幕，重新组织重构为结构化、带金句提炼的小红书图文笔记。输出纯 JSON: {title, body, tags, quotes}"
        user_prompt = f"【字幕原文】：{transcript}\\n【要求风格】：{style}\\n请输出符合小红书排版网感的笔记 JSON。"
        
        ai_resp = await ai_service.generate_text(sys_prompt, user_prompt)
        # 简单清理返回体
        clean_json = ai_resp.replace("```json", "").replace("```", "").strip()
        
        # 为了演示，直接在这里同步返回。真实场景因为耗时很长，应当返回 Task ID 供前端轮询。
        import json
        result = json.loads(clean_json)
        result["raw_transcript"] = transcript
        
        return BaseResponse(data=result)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
