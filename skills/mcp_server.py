import os
import json
import logging
import subprocess
import tempfile
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List

app = FastAPI(title="Xiaohongshu Python CDP MCP Wrapper")
logger = logging.getLogger("mcp_server")
logging.basicConfig(level=logging.INFO)

class PublishRequest(BaseModel):
    title: str
    content: str
    images: List[str] = []
    tags: List[str] = []
    visibility: str = "公开可见"
    is_original: bool = True

class SearchRequest(BaseModel):
    keyword: str

# 获取当前脚本所在目录 (skills/)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SCRIPTS_DIR = os.path.join(BASE_DIR, "scripts")

import sys

def run_cli(args: List[str], timeout: int = 60) -> dict:
    cmd_path = os.path.join(SCRIPTS_DIR, "main_cli.py")
    cmd = [sys.executable, "-u", cmd_path] + args
    logger.info(f"Executing: {' '.join(cmd)}")
    
    # 我们设置 PYTHONPATH 确保能够导入自定义的模块
    env = os.environ.copy()
    env["PYTHONPATH"] = SCRIPTS_DIR
    
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            env=env,
            timeout=timeout
        )
        if result.stdout:
            logger.info(f"CLI STDOUT: {result.stdout.strip()}")
        if result.stderr:
            logger.warning(f"CLI STDERR: {result.stderr.strip()}")
            
    except subprocess.TimeoutExpired:
        logger.error(f"CLI command timed out: {' '.join(cmd)}")
        return {"error": "CLI command timed out", "cmd": ' '.join(cmd)}
    except Exception as e:
        logger.error(f"CLI command failed: {e}")
        return {"error": str(e)}
        
    output = result.stdout.strip()
    
    try:
        if not output:
             raise ValueError("Empty stdout")
             
        # Find the first '{' and the last '}' to extract the potential JSON block
        start_idx = output.find('{')
        end_idx = output.rfind('}')
        
        if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
            json_str = output[start_idx:end_idx+1]
            try:
                return json.loads(json_str)
            except json.JSONDecodeError:
                pass
        
        # Fallback: if single line JSON exists without being the whole output
        for line in reversed(output.splitlines()):
            line = line.strip()
            if line.startswith("{") and line.endswith("}"):
                return json.loads(line)
        
        return json.loads(output)

    except Exception as e:
        logger.error(f"Failed to decode CLI output: {output}\nSTDERR: {result.stderr}\nError: {e}")
        python_error = ""
        if result.stderr:
            for line in reversed(result.stderr.strip().splitlines()):
                if line.strip():
                    python_error = line.strip()
                    break
        return {"error": python_error or f"Invalid JSON response: {str(e)}", "raw_output": output, "stderr": result.stderr}

@app.post("/api/v1/{platform}/feeds/search")
async def search_feeds(platform: str, req: SearchRequest):
    logger.info(f"Incoming search request for {platform}: {req.keyword}")
    result = run_cli([platform, "search-feeds", "--keyword", req.keyword])
    if "error" in result:
        return {"data": {"status": "搜索失败", "message": result["error"]}}
    return {"data": result}

@app.get("/api/v1/{platform}/login/status")
async def check_login_status(platform: str):
    result = run_cli([platform, "check-login"])
    return {"data": result}

@app.get("/api/v1/{platform}/login/qrcode")
async def get_login_qrcode(platform: str):
    result = run_cli([platform, "get-qrcode"])
    return {"data": result}

@app.post("/api/v1/{platform}/login/send-code")
async def send_login_code(platform: str, req: dict):
    phone = req.get("phone", "").strip()
    if not phone:
        return {"data": {"success": False, "error": "手机号不能为空"}}
    result = run_cli([platform, "send-code", "--phone", phone])
    return {"data": result}

@app.post("/api/v1/{platform}/login/verify-code")
async def verify_login_code(platform: str, req: dict):
    code = req.get("code", "").strip()
    if not code:
        return {"data": {"success": False, "error": "验证码不能为空"}}
    result = run_cli([platform, "verify-code", "--code", code])
    return {"data": result}

@app.get("/api/v1/{platform}/user/me")
async def get_my_profile(platform: str):
    result = run_cli([platform, "check-login"])
    # CDP 连接级错误直接向上游传播，不吞没
    if "error" in result and "Server Error" in str(result["error"]):
        return {"data": {"isConnected": False, "error": result["error"]}}
    if result.get("logged_in"):
        return {"data": {
            "nickname": f"Poster AI 助手 ({platform})", 
            "avatar": "", 
            "user_id": f"poster_ai_{platform}_001",
            "isConnected": True
        }}
    return {"data": {"isConnected": False}}

@app.get("/api/v1/{platform}/feeds/list")
async def list_feeds(platform: str, category: str = "全部"):
    result = run_cli([platform, "list-feeds"])
    # CLI 返回错误时不静默吞没，向上游抛出 502 使前端感知
    if "error" in result:
        logger.error(f"list-feeds 失败: {result['error']}")
        raise HTTPException(status_code=502, detail=result["error"])
    return {"data": result}

@app.post("/api/v1/{platform}/user/logout")
async def user_logout(platform: str):
    result = run_cli([platform, "delete-cookies"])
    return {"data": result}

@app.post("/api/v1/{platform}/feeds/detail")
async def get_feed_detail(platform: str, req: dict):
    feed_id = req.get("id") or req.get("feed_id")
    xsec_token = req.get("xsec_token") or ""
    if not feed_id:
        return {"data": {"error": "Missing feed_id"}}
    result = run_cli([platform, "get-feed-detail", "--feed-id", feed_id, "--xsec-token", xsec_token])
    return {"data": result}

@app.post("/api/v1/{platform}/user/sync")
async def user_sync(platform: str):
    result = run_cli([platform, "check-login"])
    return {"data": result}

@app.post("/api/v1/{platform}/publish_video")
async def publish_video(platform: str, req: dict):
    return {"data": {"status": f"暂不支持 {platform} 视频发布", "error": "CLI logic for video is pending"}}

@app.post("/api/v1/{platform}/publish")
async def publish_content(platform: str, req: PublishRequest):
    logger.info(f"Incoming publish request for {platform}: title={req.title}")
    
    with tempfile.NamedTemporaryFile(mode="w", delete=False, encoding="utf-8") as tf:
        tf.write(req.title)
        title_file = tf.name
        
    with tempfile.NamedTemporaryFile(mode="w", delete=False, encoding="utf-8") as cf:
        cf.write(req.content)
        content_file = cf.name
        
    try:
        if not req.images:
            return {"data": {"status": "发布失败", "error": "图文笔记必须至少包含一张图片"}}
            
        cmd_args = [
            platform,
            "publish", 
            "--title-file", title_file,
            "--content-file", content_file
        ]
        
        if os.getenv("XHS_EXTERNAL_CHROME", "").lower() not in ("1", "true", "yes"):
            cmd_args.append("--headless")
        
        cmd_args.append("--images")
        cmd_args.extend(req.images)
            
        if req.tags:
            cmd_args.append("--tags")
            cmd_args.extend(req.tags)
            
        if req.visibility == "仅自己可见":
            cmd_args.extend(["--visibility", req.visibility])
            
        if req.is_original:
            cmd_args.append("--original")
            
        result = run_cli(cmd_args, timeout=180)
        
        if "error" in result or not result.get("success"):
            err_msg = result.get("error") or result.get("message") or "Unknown error"
            return {"data": {"status": "发布失败", "error": err_msg, "raw": result}}
            
        return {"data": {"status": "发布成功", "message": result.get("message", "发布确认成功"), "result": result}}
        
    finally:
        os.unlink(title_file)
        os.unlink(content_file)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=18060)
