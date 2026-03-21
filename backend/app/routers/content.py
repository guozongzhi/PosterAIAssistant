import json
from fastapi import APIRouter, HTTPException
from app.models.schemas import BaseResponse, GeneratePostRequest, GeneratePostResponse
from app.services.ai_service import ai_service
from app.config import settings

router = APIRouter(prefix="/api/v1/content", tags=["Content"])

SYSTEM_PROMPT = """你是一位小红书千万级爆款操盘手。你需要根据用户的提示生成一篇高质量、极具网感的小红书图文笔记。
你的输出必须是纯粹且合法的 JSON 对象，不要含有任何 Markdown 标记或代码块语法，格式严格遵守如下：
{
  "predict_score": 95, 
  "word_count": 300,
  "title": "爆款标题",
  "body": "正文(使用适当emoji分段)",
  "tags": ["#标签1", "#标签2"],
  "images_suggestions": ["封面图描述", "配图1描述"]
}
"""

@router.post("/generate-post", response_model=BaseResponse)
async def mock_generate_post(req: GeneratePostRequest):
    """
    通过 AI 引擎生成贴文内容。以 JSON 模式确保双端契约严谨。
    """
    user_prompt = f"请生成一篇小红书笔记：\\n主题：{req.topic}\\n风格：{req.style}\\n篇幅要求：{req.length}\\n自动添加话题/标签：{req.auto_tags}\\n要求结构清晰，引入痛点/行动号召：{req.hit_elements}"
    
    try:
        # TODO: 后续可以由前端传递 provider，当前默认为 Claude
        provider = "claude" if settings.ANTHROPIC_API_KEY else ("openai" if settings.OPENAI_API_KEY else "claude")
        
        response_text = await ai_service.generate_text(
            system_prompt=SYSTEM_PROMPT,
            user_prompt=user_prompt,
            provider=provider
        )
        
        # 尝试剥离模型万一返回的 Markdown 代码块
        clean_json = response_text.replace("```json", "").replace("```", "").strip()
        data_dict = json.loads(clean_json)
        
        mock_data = GeneratePostResponse(**data_dict)
        return BaseResponse(data=mock_data)
        
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"LLM did not return valid JSON: {response_text}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
