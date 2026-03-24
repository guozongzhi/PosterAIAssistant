from pydantic import BaseModel, Field
from typing import List, Optional, Any
from datetime import datetime

# --- 通用响应模型 ---
class BaseResponse(BaseModel):
    code: int = 200
    message: str = "success"
    data: Optional[Any] = None

# --- 系统配置 ---
class SetModelConfigRequest(BaseModel):
    model_provider: str
    api_key: str
    api_endpoint: Optional[str] = None
    max_tokens: int = 2048
    temperature: float = 0.7

# --- 内容生成 (Generate) ---
class GeneratePostRequest(BaseModel):
    topic: str
    style: str
    length: str = "medium"
    auto_tags: bool = True
    hit_elements: bool = True
    system_prompt: Optional[str] = None  # 用户自定义系统提示词（可选，留空则使用默认）
    reference_context: Optional[str] = None

class SearchContextRequest(BaseModel):
    topic: str

class SearchContextResponse(BaseModel):
    context_string: str
    references: List[dict]

class GeneratePostResponse(BaseModel):
    predict_score: int
    word_count: int
    title: str
    body: str
    tags: List[str]
    images_suggestions: List[str]

# --- MCP 发现页与复刻 (Inspire & Replicate) ---
class MCPFeedItem(BaseModel):
    feed_id: str
    xsec_token: str
    title: str
    cover_url: str
    author_name: str
    likes: int

class ReplicatePostRequest(BaseModel):
    url_or_id: str
    focus_aspect: str = "文案结构"

# --- 异步处理与多媒体抽象 ---
class TaskStatusResponse(BaseModel):
    task_id: str
    status: str  # processing, completed, failed
    progress: int
    result: Optional[Any] = None

# --- 书籍拆解 (Book) ---
class BookAnalyzeRequest(BaseModel):
    book_name: str
    aspect: str

class BookAnalyzeResponse(BaseModel):
    summary: str
    highlights: List[str]
    mindmap_data: Optional[Any] = None

# --- 博客生成 (Blog) ---
class GenerateBlogRequest(BaseModel):
    topic: str
    blog_type: str
    platform: str

# --- 播客 (Podcast) ---
class PodcastGenerateRequest(BaseModel):
    topic: str
    podcast_type: str

class PodcastGenerateResponse(BaseModel):
    theme: str
    duration_estimate: str
    script_segments: List[dict]
    bgm_suggestions: List[dict]

# --- 视频脚本 (Video Script) ---
class VideoScriptRequest(BaseModel):
    topic: str
    video_type: str
    platform: str

class VideoScriptShot(BaseModel):
    shot_num: int
    time_range: str
    title: str
    narration: str
    shot_desc: str
    camera: str
    mood: str

class VideoScriptResponse(BaseModel):
    total_duration: str
    completion_rate_predict: int
    shots: List[VideoScriptShot]
