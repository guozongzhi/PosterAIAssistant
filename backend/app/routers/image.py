from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.models.schemas import BaseResponse
from app.services.image_gen import image_gen_service

router = APIRouter(prefix="/api/v1/image", tags=["Image"])

class GenerateImageRequest(BaseModel):
    prompt: str
    aspect_ratio: str = "1:1"
    style: str = "写实场景"

@router.post("/generate", response_model=BaseResponse)
async def generate_image_api(req: GenerateImageRequest):
    """
    提供文生图的代理中转：组合 style 到 prompt，调用 image_gen_service。
    """
    try:
        final_prompt = f"风格要求：{req.style}。画面内容：{req.prompt}"
        image_url = await image_gen_service.generate_image(prompt=final_prompt, aspect_ratio=req.aspect_ratio)
        
        if not image_url:
            raise HTTPException(status_code=500, detail="Generated image URL is empty.")
            
        return BaseResponse(data={
            "image_url": image_url,
            "prompt_used": final_prompt
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
