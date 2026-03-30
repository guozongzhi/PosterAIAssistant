import json
import os
import uuid
import shutil
from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from pydantic import BaseModel
from app.models.schemas import BaseResponse, GeneratePostRequest, GeneratePostResponse, SearchContextRequest, SearchContextResponse
from app.services.ai_service import ai_service
from app.services.image_search import image_search_service
from app.services.mcp_client import mcp_client
from app.config import settings

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "user_config", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

def calc_xhs_title_len(s: str) -> int:
    """对齐 Go 端的 xhsutil.CalcTitleLength 逻辑"""
    byte_len = 0
    for char in s:
        # 非 ASCII 算 2 字节，ASCII 算 1 字节
        if ord(char) > 127:
            byte_len += 2
        else:
            byte_len += 1
    return (byte_len + 1) // 2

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

@router.get("/default-prompt")
async def get_default_prompt():
    """返回默认的系统提示词，供前端初始化编辑区。"""
    return BaseResponse(data={"prompt": SYSTEM_PROMPT})


class SearchImagesRequest(BaseModel):
    keyword: str
    count: int = 4
    use_ai: bool = False

@router.post("/search-images", response_model=BaseResponse)
async def search_images_endpoint(req: SearchImagesRequest):
    """
    提供双模图库获取：默认通过 MCP 小红书抓取真实高清原图，或选择高质聚合 AI 智能生图。
    """
    try:
        images = await image_search_service.search_aggregated_images(req.keyword, req.count, req.use_ai)
        return BaseResponse(data={"images": images})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/search-context", response_model=BaseResponse)
async def get_search_context(req: SearchContextRequest):
    """
    单独抽离的搜索步骤，返回 RAG 上下文与结构化的详情列表。
    """
    context_string = ""
    references = []
    try:
        search_resp = await mcp_client.call_tool("search_feeds", {"keyword": req.topic})
        data_text = search_resp.get("data", "{}")
        if data_text:
            parsed = json.loads(data_text)
            feeds = parsed.get("feeds", []) if isinstance(parsed, dict) else (parsed if isinstance(parsed, list) else [])
            
            if feeds:
                ref_lines = []
                for idx, item in enumerate(feeds[:8]): # 优先取前 8 篇
                    note = item.get("noteCard", item)
                    title = note.get("displayTitle", note.get("title", ""))
                    interact = note.get("interactInfo", {})
                    likes = interact.get("likedCount", note.get("likes", "0"))
                    desc = note.get("desc", "")
                    
                    if title or desc:
                        if title:
                            references.append({
                                "title": title,
                                "likes": likes,
                                "desc": desc[:80] + "..." if len(desc) > 80 else desc
                            })
                        ref_lines.append(f"{idx+1}. 标题：{title} | 互动量：{likes}")
                        if desc:
                            ref_lines.append(f"   摘要：{desc[:100]}...")
                
                if ref_lines:
                    context_string = (
                        "【系统首发搜索到的当前全网最热门的相关真实笔记参考（请尽量模仿其网感和切入点，"
                        "严禁捏造虚假产品参数或不存在的事实事实）】：\n" + 
                        "\n".join(ref_lines) + 
                        "\n\n请严格基于以上真实语料的风格、痛点与结构，结合以下用户诉求生成一篇全新的小红书笔记：\n"
                    )
    except Exception as e:
        print(f"RAG Search Context failed: {e}")
        
    return BaseResponse(data=SearchContextResponse(context_string=context_string, references=references).dict())

@router.post("/generate-post", response_model=BaseResponse)
async def mock_generate_post(req: GeneratePostRequest):
    """
    通过 AI 引擎生成贴文内容。以 JSON 模式确保双端契约严谨。
    直接接收前端传入的 reference_context。
    """
    reference_context = req.reference_context if req.reference_context else ""
    user_prompt = f"{reference_context}主题：{req.topic}\n风格：{req.style}\n篇幅要求：{req.length}\n自动添加话题/标签：{req.auto_tags}\n要求结构清晰，引入痛点/行动号召：{req.hit_elements}"
    
    # 优先使用前端传来的自定义提示词，否则 fallback 到默认
    active_prompt = req.system_prompt if req.system_prompt else SYSTEM_PROMPT
    
    try:
        response_text = await ai_service.generate_text(
            system_prompt=active_prompt,
            user_prompt=user_prompt,
            domain="copywriting"
        )
        
        # 多层清洗：剥离模型可能返回的 Markdown 代码块、前后垃圾字符
        clean_json = response_text.strip()
        # 处理 ```json ... ``` 包裹（含可能的多层嵌套）
        while clean_json.startswith("```"):
            # 去掉开头的 ```json 或 ```
            first_newline = clean_json.find("\n")
            if first_newline != -1:
                clean_json = clean_json[first_newline + 1:]
            else:
                clean_json = clean_json[3:]
            # 去掉结尾的 ```
            if clean_json.endswith("```"):
                clean_json = clean_json[:-3]
            clean_json = clean_json.strip()
        
        # 尝试提取第一个完整的 JSON 对象 { ... }
        start_idx = clean_json.find("{")
        end_idx = clean_json.rfind("}")
        if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
            clean_json = clean_json[start_idx:end_idx + 1]
        
        try:
            data_dict = json.loads(clean_json)
        except json.JSONDecodeError:
            # 最后尝试：去掉控制字符
            import re
            clean_json = re.sub(r'[\x00-\x1f\x7f]', '', clean_json)
            # 保留换行符用于 body 字段
            clean_json = clean_json.replace('\\n', '\n')
            data_dict = json.loads(clean_json)
        
        mock_data = GeneratePostResponse(**data_dict)
        return BaseResponse(data=mock_data)
        
    except json.JSONDecodeError as e:
        import traceback
        print(f"JSON PARSE ERROR: {e}\nRAW RESPONSE:\n{response_text[:1000]}")
        raise HTTPException(status_code=500, detail=f"AI 模型返回的内容不是合法 JSON，请尝试更换模型或调整提示词。错误: {str(e)}")
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

class PolishRequest(BaseModel):
    text: str
    instruction: str = "请修饰这段文字，使其文笔更加流畅、自然且富有小红书网感。"

@router.post("/polish", response_model=BaseResponse)
async def polish_text(req: PolishRequest):
    """
    针对选定的文本片段提供定向改写与润色。
    """
    user_prompt = f"请根据以下具体要求对给定文本进行改写或润色。\n要求：{req.instruction}\n原文本：\n{req.text}\n\n注意：你的回复只能包含改写后的纯文本内容，禁止出现任何前后缀铺垫、问候语或 Markdown 标记。"
    
    try:
        response_text = await ai_service.generate_text(
            system_prompt="你是一位专业的内容编辑和爆款文案操盘手。",
            user_prompt=user_prompt,
            domain="copywriting"
        )
        
        # 简单清理可能残留的外层引号
        clean_text = response_text.strip(' "\'')
        return BaseResponse(data={"text": clean_text})
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class PublishRequest(BaseModel):
    title: str
    body: str
    tags: list[str] = []
    visibility: str = "public"
    image_urls: list[str] = []

@router.post("/publish", response_model=BaseResponse)
async def publish_post_to_platform(req: PublishRequest):
    """
    正式对接 MCP 容器执行发布。
    """
    try:
        # 强制将标题限制为最多 18 个字符，以适配小红书严格的 20 字限制，防止因全/半角或 Emoji 计算差异导致 MCP 服务拒收 500
        safe_title = str(req.title)
        if len(safe_title) > 18:
            safe_title = safe_title[0:18]

        # 重大修正：此处必须对齐 Go 端 Skills/types.go 中的 PublishRequest 结构
        publish_args = {
            "title": safe_title,
            "content": req.body,      # 对应 Go 的 Content
            "images": req.image_urls, # 对应 Go 的 Images []string
            "tags": [t.strip("#") for t in req.tags], # Go 内部会补 # 逻辑，这里传入纯文本列表
            "visibility": "公开可见" if req.visibility == "public" else "仅自己可见",
            "is_original": True       # 默认开启原创声明
        }
        
        print(f"DEBUG: Calling MCP Publish with args: {json.dumps(publish_args, ensure_ascii=False)}")
        
        # 调用 MCP 真实发布工具
        res = await mcp_client.call_tool("publish_content", publish_args)
        
        # 解析返回结果
        raw_res_data = res.get("data", "{}")
        remote_data = json.loads(raw_res_data)
        
        # 检查内部状态是否隐藏了错误
        if isinstance(remote_data, dict):
            is_failed = (
                remote_data.get("status") == "发布失败" or 
                "error" in remote_data or 
                (remote_data.get("code") and remote_data.get("code") != 200)
            )
            if is_failed:
                err_msg = remote_data.get("message") or remote_data.get("error") or "未知错误"
                return BaseResponse(code=500, message=f"小红书发布失败: {err_msg}", data=remote_data)

        # 二次检查：返回的数据如果是字符串本身包含 'error' 或者 '失败'
        if isinstance(remote_data, str) and ("error" in remote_data.lower() or "失败" in remote_data):
            return BaseResponse(code=500, message=f"小红书发布失败: {remote_data}", data={"raw": remote_data})

        return BaseResponse(
            message=f"已成功通过自动化引擎发布至小红书（{publish_args['visibility']}）", 
            data=remote_data
        )
    except Exception as e:
        print(f"CRITICAL ERROR during MCP publish: {str(e)}")
        return BaseResponse(code=500, message=f"链路通信异常: {str(e)}", data=None)

@router.post("/save-draft", response_model=BaseResponse)
async def save_post_draft(req: PublishRequest):
    """
    保存内容至草稿箱。
    """
    print(f"DEBUG: Saving draft - {req.title}")
    return BaseResponse(message="草稿保存成功", data={"draft_id": "draft_mock_999"})

@router.post("/upload-image", response_model=BaseResponse)
async def upload_image(file: UploadFile = File(...)):
    """
    接收用户上传的本地图片，保存至 user_config/uploads/ 并返回可访问 URL。
    """
    allowed_ext = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"}
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in allowed_ext:
        raise HTTPException(status_code=400, detail=f"不支持的图片格式: {ext}")
    
    unique_name = f"{uuid.uuid4().hex}{ext}"
    save_path = os.path.join(UPLOAD_DIR, unique_name)
    
    with open(save_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    
    # 返回可通过静态文件挂载访问的 URL
    url = f"/api/v1/content/uploads/{unique_name}"
    return BaseResponse(data={"url": url, "filename": unique_name})

@router.get("/uploads/{filename}")
async def serve_uploaded_image(filename: str):
    """提供已上传图片的静态文件访问。"""
    filepath = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="图片不存在")
    return FileResponse(filepath)
