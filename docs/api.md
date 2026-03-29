# 后端 API 接口设计 (API Docs)

本文档定义 Poster AI Assistant 目前全量的核心接口调用结构。后端主服务默认部署于 `http://localhost:8000`，所有接口遵循 `/api/v1` 基础前缀规范。

## 1. 全局配置与模型管理 (Config)

### 1.1 获取模型配置列表
- **URL**: `/api/v1/config/models`
- **Method**: `GET`
- **说明**: 获取当前系统加载的所有大模型/外部 API 的配置设定信息。

### 1.2 保存模型配置
- **URL**: `/api/v1/config/models/save`
- **Method**: `POST`
- **说明**: 接收前端的用户自定义模型设定（如 Claude 配置、DALL-E 及自定义后端终点等）并持久化保存至服务端配置存储中。

### 1.3 测试模型连通性
- **URL**: `/api/v1/config/models/test`
- **Method**: `POST`
- **说明**: 给定一组 API Key 与 endpoint，发包试探以验证配置是否有效。

---

## 2. 自动化基座 (MCP) 鉴权与状态

### 2.1 检查登录状态
- **URL**: `/api/v1/mcp/login/status`
- **Method**: `GET`
- **说明**: 后端查询 MCP 所挂载 Chrome 的现存会话中，小红书等目标平台的登录活性。

### 2.2 请求登录二维码
- **URL**: `/api/v1/mcp/login/qrcode`
- **Method**: `GET`
- **说明**: 触发底层无头浏览器进行扫码登陆，并将生成的 base64 图像流返回供用户扫描。

### 2.3 基于 Cookie 登录
- **URL**: `/api/v1/mcp/login/cookies`
- **Method**: `POST`
- **说明**: 直接利用抓包取得的 Cookie 文件或文本注入浏览器上下文。

### 2.4 短信验证码逻辑
- **URL**: `/api/v1/mcp/login/send-code`，`/api/v1/mcp/login/verify-code`
- **Method**: `POST`
- **说明**: 手机号验证码模拟登录。

### 2.5 获取当前账号信息
- **URL**: `/api/v1/mcp/user/me`
- **Method**: `GET`
- **说明**: 抓取或返回当前登录账号的创作者信息。

### 2.6 会话注销 / 数据强制同步
- **URL**: `/api/v1/mcp/user/logout` (POST), `/api/v1/mcp/user/sync` (POST)
- **说明**: 清理会话，以及强制将当前浏览器的信息映射到缓存持久层中。

---

## 3. 数据发现与关联搜索

### 3.1 获取发现页热版灵感
- **URL**: `/api/v1/mcp/inspire-feed`
- **Method**: `GET`
- **说明**: 后端直接调用原生浏览器基座获取目标平台热榜推荐数据，并在本地做缓存处理。

### 3.2 笔记搜索与爬取
- **URL**: `/api/v1/mcp/search`
- **Method**: `GET`
- **说明**: 发起平台全局搜索（支持热词或品类词查询）。

### 3.3 搜索上下文组装
- **URL**: `/api/v1/content/search-context`
- **Method**: `POST`
- **说明**: 后端搜集指定话题下的相关物料以辅助拼装用于注入 LLM Prompt 的外部知识库事实内容。

---

## 4. 核心图文生成与流转控制

### 4.1 智能贴文生成
- **URL**: `/api/v1/content/generate-post`
- **Method**: `POST`
- **说明**: 输入主题需求（通过 LLM_PROVIDER 控制引擎），模型直接输出带有富标题、结构化段落的大段推文。

### 4.2 获取默认 Prompt 预设
- **URL**: `/api/v1/content/default-prompt`
- **Method**: `GET`

### 4.3 智能润色
- **URL**: `/api/v1/content/polish`
- **Method**: `POST`
- **说明**: 将用户手写的粗稿，结合所选语气的预设 Prompt 进一步大修。

### 4.4 笔记复刻 / 扒稿重组
- **URL**: `/api/v1/mcp/replicate`
- **Method**: `POST`
- **说明**: 提交爆款原帖链接，请求 MCP 分析结构并结合目标内容产生差异化翻改版本。

### 4.5 媒体上传与暂存图库读取
- **URL**: `/api/v1/content/upload-image` (POST), `/api/v1/content/uploads/{filename}` (GET)
- **说明**: 协助前端落盘富文本过程中的本地图片插入。

### 4.6 自动化一键发布
- **URL**: `/api/v1/content/publish`
- **Method**: `POST`
- **说明**: 将确认好的最终图文对象下发给 Chrome/MCP 自动执行 DOM 级模拟点击的发布流程。

### 4.7 暂存草稿
- **URL**: `/api/v1/content/save-draft`
- **Method**: `POST`

---

## 5. 多媒体生成处理

### 5.1 视频提取与转换
- **URL**: `/api/v1/media/video-to-note`
- **Method**: `POST`
- **说明**: 使用 Whisper 切片识别音轨并产生可读笔记大纲。（由于耗时较长可能采用 Celery 队列调度，返回立即 Task ID）。

### 5.2 AI 生图指令分发
- **URL**: `/api/v1/image/generate`
- **Method**: `POST`
- **说明**: 配合 Midjourney/DALL-E 提供配图的异步或同步化生成接口。

### 5.3 数字人广播计算
- **URL**: `/api/v1/digital_human/generate`
- **Method**: `POST`
- **说明**: 调用如 HeyGen 之类数字人视频服务产生口播成片，返回为异步操作状态句柄。

---

## 6. 全局异步状态查询

### 6.1 轮询任务状态
- **URL**: `/api/v1/tasks/{task_id}`
- **Method**: `GET`
- **说明**: 前端针对音视频等所有会引发 HTTP 阻塞的任务请求 Task_ID 的完成进度以及取回结果 Payload 数据。格式返回举例：
  ```json
  {
    "status": "processing",  // processing / completed / failed
    "progress": 75,
    "result": null 
  }
  ```
