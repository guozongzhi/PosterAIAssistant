import logging
from typing import Optional
from openai import AsyncOpenAI
from app.config import settings

logger = logging.getLogger(__name__)

class ImageGenService:
    def __init__(self):
        # 默认使用 OpenAI DALL-E 3 生成图片，需要用户在鉴权或环境变量中提供 OPENAI_API_KEY
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None
        
    async def generate_image(self, prompt: str, aspect_ratio: str = "1:1") -> Optional[str]:
        """
        调用 DALL-E 生成图片，返回可访问的公开/带签名 URL。
        对于通义万象的支持可根据 IMAGE_PROVIDER 在这里扩充。
        """
        if not self.client:
            logger.error("OpenAI client is not initialized for Image Generation.")
            raise Exception("Image generation service is not configured (Missing OPENAI_API_KEY).")
        
        # 尺寸映射
        size_mapping = {
            "1:1": "1024x1024",
            "16:9": "1024x1792", # DALL-E 标准支持
            "3:4": "1024x1024"  # Fallback
        }
        
        try:
            response = await self.client.images.generate(
                model="dall-e-3",
                prompt=prompt,
                size=size_mapping.get(aspect_ratio, "1024x1024"),
                quality="standard",
                n=1,
            )
            return response.data[0].url
        except Exception as e:
            logger.error(f"Image generation failed: {e}")
            raise Exception(f"Failed to generate image: {e}")

image_gen_service = ImageGenService()
