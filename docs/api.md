# 后端 API 接口设计 (API Docs)

本篇定义 Poster AI Assistant 的核心接口调用结构。后端域名暂定部署于 `http://localhost:8000`，所有接口遵循 `/api/v1` 前缀规范。

## 1. 全局模型与秘钥管理

### 1.1 设置模型配置
- **URL**: `/api/v1/config/model`
- **Method**: `POST`
- **说明**: 接收前端的用户自定义模型设定（如 Claude API Key 或自定义 OpenAI Format 请求地址）
- **Request Body**:
  ```json
  {
    "model_provider": "claude",  // claude / gpt-4o / custom
    "api_key": "sk-xxxxxx",
    "api_endpoint": "https://api.anthropic.com/v1/",
    "max_tokens": 2048,
    "temperature": 0.7,
    "prompt_template": "你是一位专注于美妆护肤的小红书专家..." 
  }
  ```
- **Response**: `200 OK`

---

## 2. 文本类能力同步生成

### 2.1 智能内容生成 (小红书贴文)
- **URL**: `/api/v1/content/generate-post`
- **Method**: `POST`
- **说明**: 输入主题词及选项，大模型直接输出仿写好的排版结构及配图建议。
- **Request Body**:
  ```json
  {
    "topic": "职场穿搭灵感",
    "style": "深度测评",
    "length": "medium",  // short / medium / long
    "auto_tags": true,
    "hit_elements": true
  }
  ```
- **Response**:
  ```json
  {
    "code": 200,
    "data": {
      "predict_score": 94,
      "word_count": 368,
      "title": "防晒届的「隐藏秘籍」！夏天出门不踩雷...",
      "body": "姐妹们！夏天来了，防晒真的是护肤里最最最最重要的一步！...",
      "tags": ["#夏日防晒攻略", "#护肤干货"],
      "images_suggestions": ["夏日清新风手持防晒霜", "多云遮阳反例"]
    }
  }
  ```

---

## 3. 小红书 MCP 联动

### 3.1 获取发现页灵感贴文
- **URL**: `/api/v1/mcp/inspire-feed`
- **Method**: `GET`
- **说明**: 后端直接调用 `xiaohongshu-mcp` 获取推荐摘要，并在 Redis 建立 1 小时级别热度缓存。
- **Query Params**: `category=全部`
- **Response**: 返回标准贴文对象数组，包含赞藏评数据和标题。

---

## 4. 多媒体与异步处理任务

### 4.1 视频转笔记提炼
- **URL**: `/api/v1/media/video-to-note`
- **Method**: `POST`
- **说明**: 需要长时阻塞并消耗算力。提交视频文件时，接口立刻返回任务 ID。
- **Request Body**: FormData (包含 `video_file`, `lang` 参数)
- **Response**:
  ```json
  {
    "code": 202,
    "message": "Task queued successfully",
    "data": {
      "task_id": "v2n-8b9a1-xxxx-yyyy"
    }
  }
  ```

### 4.2 查询任务进度 / 结果
- **URL**: `/api/v1/tasks/{task_id}`
- **Method**: `GET`
- **说明**: 轮询查询视频转译或播客生成的完成进度。
- **Response**:
  ```json
  {
    "code": 200,
    "data": {
      "status": "processing",  // processing / completed / failed
      "progress": 75,
      "result": null // 如果 completed，则附带解析好的全量贴文和时间戳数据
    }
  }
  ```
