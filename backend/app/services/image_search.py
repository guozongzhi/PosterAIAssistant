import random
import logging
from urllib.parse import quote
from app.services.ai_service import ai_service
from app.services.mcp_client import mcp_client
import json

logger = logging.getLogger(__name__)

class ImageSearchService:
    async def search_aggregated_images(self, raw_keyword: str, count: int = 4, use_ai: bool = False) -> list[dict]:
        """
        根据选项决定：是搜索小红书真实配图，还是调用大模型生成英文提示词后调用 AI 作图。
        """
        if not raw_keyword or not raw_keyword.strip():
            raw_keyword = "生活方式"
            
        if not use_ai:
            return await self._search_xhs_real_images(raw_keyword, count)
        else:
            return await self._generate_ai_images(raw_keyword, count)

    async def _search_xhs_real_images(self, keyword: str, count: int) -> list[dict]:
        images = []
        seen_urls = set()
        try:
            logger.info(f"开始从小红书平台搜索真实配图: {keyword}")
            resp = await mcp_client.call_tool("search_feeds", {"keyword": keyword})
            data_text = resp.get("data", "{}")
            if data_text:
                parsed = json.loads(data_text)
                feeds = parsed.get("feeds", []) if isinstance(parsed, dict) else (parsed if isinstance(parsed, list) else [])
                
                # Extract image list
                for item in feeds:
                    note = item.get("noteCard", item)
                    # Use cover image or multiple images
                    cover = note.get("cover")
                    url = None
                    if isinstance(cover, dict):
                        url = cover.get("urlDefault") or cover.get("url") or cover.get("urlPre")
                    elif isinstance(cover, str) and cover.startswith("http"):
                        url = cover
                    
                    if url and url not in seen_urls:
                        seen_urls.add(url)
                        images.append({"url": url, "source": "小红书真实配图"})
                    
                    imagesList = note.get("imagesList", [])
                    for img_obj in imagesList:
                        if isinstance(img_obj, dict):
                            img_url = img_obj.get("urlDefault") or img_obj.get("url")
                        elif isinstance(img_obj, str) and img_obj.startswith("http"):
                            img_url = img_obj
                        else:
                            continue
                            
                        if img_url and img_url not in seen_urls:
                            seen_urls.add(img_url)
                            images.append({"url": img_url, "source": "小红书真实配图"})
                            
                    if len(images) >= count * 2: # Get some extra to return distinct
                        break
        except Exception as e:
            logger.error(f"小红书实图搜索失败: {e}")
            
        # Fallback if XHS fetching completely failed
        if not images:
            logger.warning("小红书找不到相关配图，降级走 AI")
            return await self._generate_ai_images(keyword, count)
            
        return images[:count]

    async def _generate_ai_images(self, raw_keyword: str, count: int) -> list[dict]:
            
        sys_prompt = (
            "你是一个专业的插画/摄影图搜索助理。"
            "请根据用户提供的中文主题词，将其转化为："
            "1. 适合AI生成的高质量英文长描述提示词（约5-10字，如 'cinematic elegant winter office fashion cold tones'）"
            "2. 适合传统图库检索的单个核心英文关键词（如 'fashion'）。"
            "严格只返回两行内容，格式如下（不加任何前缀和额外废话）：\n"
            "[长描述]\n"
            "[单个词]"
        )
        
        prompt = "high quality cinematic lifestyle"
        tag = "lifestyle"
        
        try:
            llm_res = await ai_service.generate_text(
                system_prompt=sys_prompt,
                user_prompt=raw_keyword,
                domain="image",
                temperature=0.7,
                max_tokens=50
            )
            
            lines = [line.strip() for line in llm_res.split('\n') if line.strip()]
            if len(lines) >= 2:
                prompt = lines[0]
                tag = lines[1]
                # 有些模型可能会带前缀返回，简单的剔除处理
                for prefix in ["1.", "2.", "Desc:", "Tag:", "描述:", "关键词:", "提示词:"]:
                    if prompt.startswith(prefix): prompt = prompt.replace(prefix, "").strip()
                    if tag.startswith(prefix): tag = tag.replace(prefix, "").strip()
            elif len(lines) == 1:
                prompt = lines[0]
                tag = prompt.split()[0]
                
        except Exception as e:
            logger.warning(f"大模型翻译图库关键词失败，使用默认值兜底。错误: {e}")
            pass
            
        logger.info(f"图库优化结果 => Prompt: {prompt} | Tag: {tag}")
        images = []
        
        # 渠道：高质量概念图库 (基于纯 tag 检索)
        # เนื่องจาก Pollinations AI 近期增加了 API Key 端点鉴权，故暂时全量使用 LoremFlickr 高清图床保障可用性
        for i in range(count):
            lock_id = random.randint(100, 9999)
            images.append({"url": f"https://loremflickr.com/400/500/{quote(tag)}?lock={lock_id}", "source": "AI 高清图库"})
        
        return images

image_search_service = ImageSearchService()
