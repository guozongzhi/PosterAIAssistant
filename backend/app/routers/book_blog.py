import json
from fastapi import APIRouter, HTTPException
from app.models.schemas import BaseResponse, BookAnalyzeRequest, BookAnalyzeResponse, GenerateBlogRequest
from app.services.ai_service import ai_service
from app.config import settings

book_router = APIRouter(prefix="/api/v1/book", tags=["Book"])
blog_router = APIRouter(prefix="/api/v1/blog", tags=["Blog"])

@book_router.post("/analyze", response_model=BaseResponse)
async def analyze_book(req: BookAnalyzeRequest):
    """
    书籍拆解接口
    """
    try:
        sys_prompt = "你是一位知名说书人兼知识拆解专家。用户会提供书籍名和侧重点，请你输出纯 JSON 格式：{'summary': '核心主旨描述', 'highlights': ['金句1', '金句2'], 'mindmap_data': 'markdown格式的思维导图节点'}"
        user_prompt = f"书籍：《{req.book_name}》\\n侧重拆解方向：{req.aspect}"
        
        provider = "claude" if settings.ANTHROPIC_API_KEY else "openai"
        ai_resp = await ai_service.generate_text(sys_prompt, user_prompt, provider=provider)
        
        clean_json = ai_resp.replace("```json", "").replace("```", "").strip()
        data = json.loads(clean_json)
        
        return BaseResponse(data=data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Book analyze failed: {str(e)}")


@blog_router.post("/generate", response_model=BaseResponse)
async def generate_blog(req: GenerateBlogRequest):
    """
    博客生成接口
    """
    try:
        sys_prompt = "你是一位深谙 SEO 与各大平台调性的高阶技术/商业长文撰稿人。请输出纯 JSON 格式：{'title': '吸引人的标题', 'outline': ['H2标题1', 'H2标题2'], 'content': 'Markdown格式的长文正文', 'seo_keywords': ['词1']}"
        user_prompt = f"博客主题：{req.topic}\\n博客类型：{req.blog_type}\\n目标平台：{req.platform}"
        
        provider = "claude" if settings.ANTHROPIC_API_KEY else "openai"
        ai_resp = await ai_service.generate_text(sys_prompt, user_prompt, provider=provider)
        
        clean_json = ai_resp.replace("```json", "").replace("```", "").strip()
        data = json.loads(clean_json)
        
        return BaseResponse(data=data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Blog generation failed: {str(e)}")
