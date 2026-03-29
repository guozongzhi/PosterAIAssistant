# 系统架构设计 (Architecture)

本文档阐述 Poster AI Assistant 的技术选型、模块结构及核心数据流设计。

## 1. 整体架构图景

系统划分为三个关键层面：**视图层 (Frontend)**、**业务调度层 (Backend)** 和 **能力提供层 (AI / MCP)**。

```mermaid
graph TD;
    subgraph Frontend [前端 (Next.js 14)]
        UI[视图 UI 组件] --> State[Zustand 状态管理]
        State --> Fetcher[React Query]
    end

    subgraph Backend [后端 (FastAPI)]
        Matcher[API Router 路由表]
        Matcher --> Auth[密钥/模型管理模块]
        Matcher --> SyncBiz[同步业务: 文本生成/MCP桥接]
        Matcher --> AsyncBiz[异步业务: 音视频生成]
        
        AsyncBiz --> MQ[Celery + Redis]
    end

    subgraph Ability [底层自动化能力栈]
        LLM[大语言模型 (Claude等)] 
        MCP[skills/mcp_server.py (基于Python进程交互)]
        AudioVideo[TTS / Whisper / 数字人API]
    end

    Fetcher -- "REST / WebSocket" --> Matcher
    SyncBiz -- "HTTP/SDK" --> LLM
    SyncBiz -- "MCP Protocol" --> MCP
    MQ -- "Worker Executor" --> AudioVideo
```

## 2. 前端设计规范 (Next.js)

- **框架**：使用 Next.js 14 的 App Router 模式。
- **样式**：基于 `TailwindCSS`。所有颜色主题（如原型的 `--red: #FF2442` 等）统一配置于 `tailwind.config.ts` 的 `theme.colors` 中。
- **网络请求**：全局通过 Axios 打包通用前置拦截器，同时借由 `TanStack React Query` 进行数据的请求、重试与缓存管理。
- **多页面状态**：应用内部分共享配置（如设置的模型 API 密钥、侧边栏激活项、当前编写的草稿内容）存储至 `Zustand`。

## 3. 后端设计规范 (FastAPI)

- **路由模块化**：在 `app/routers/` 目录下根据业务模块拆分（如 `/api/inspire`, `/api/generate`, `/api/media` 等）。
- **同步任务**：基于 `HTTPClient` (Httpx) 和各类官方 SDK（如 OpenAI库）以 `async def` 方式直连大模型和 MCP 客户端，保证高吞吐。
- **异步任务**：针对视频拆解、播客生成等易超时的媒体加工，统一推送至 `Celery` 队列，并将对应 task_id 返还前端。
- **系统安全**：不在前端存储明文 API Key，所有 Key 将在「模型设置」页面配置后通过加密请求存储于后端，并统一代理发包。

## 4. 小红书 MCP 与自动化机制交互策略

基于项目现阶段结构，移除了前述的 Go-based 独立 HTTP 服务器容器。取而代之的是位于 `skills/` 下的 `mcp_server.py` 服务进程体系。
FastAPI 系统作为指令分发器，与该基于 Python 的独立基座通过标准的 MCP 工具代理方式通讯，底层交互引擎依托于宿主机环境原生的 Chrome Debug 句柄控制与无头数据抓取逻辑。

支持的核心 MCP Tool：
- `get_recommend_feed`：用于实现“灵感发现”的热榜推荐。
- `search_notes`：实现主题词检索，获取待复刻或分析的原帖链接。
- `get_note_detail`：解析贴文结构及标签分布供 Claude 分析仿写。
