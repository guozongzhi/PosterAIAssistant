# 🎨 Poster AI Assistant

> 小红书 AI 内容助手 — 一站式开源创作工作站

一个面向小红书（及多平台）内容创作者的全开源 AI 创作工具，涵盖灵感发现、文案生成、爆款复刻、视频笔记提炼、书籍拆解、图片 AI、博客生成、播客生成、视频脚本、数字人视频等 **11 个独立功能模块**。

## ✨ 核心特性

| 特性 | 说明 |
|------|------|
| 🧭 灵感发现 | 通过小红书 MCP 实时抓取热门话题与推荐内容 |
| ▦ 内容生成 | AI 一键生成带标题、正文、标签的完整小红书笔记 |
| 🔗 内容复刻 | 分析爆款帖结构，AI 仿写同款高质量文案 |
| 🎬 视频转笔记 | 上传视频，Whisper 识别语音并自动提炼图文笔记 |
| 📖 书籍拆解 | 搜索书籍，AI 生成读书笔记、金句摘录与思维导图 |
| 🖼️ 图片 AI | AI 文生图生成封面/配图，支持精修滤镜 |
| 🧑‍💻 数字人视频 | 选择形象 + 输入文案 → 生成口播视频 |
| ✒️ 博客生成 | AI 生成长文博客，含大纲、SEO 优化、配图建议 |
| 🎙️ 播客生成 | 多嘉宾角色的完整播客脚本、问题清单与配乐方案 |
| 🎞️ 视频脚本 | 分镜脚本 + 旁白 + 镜头运动 + 时间轴可视化 |
| ⚙️ 模型设置 | 支持 Claude / GPT-4o / 通义千问 / 自定义模型 |

## 🏗️ 技术架构

```
┌───────────────────────────────────────────────────────────┐
│                    用户浏览器                               │
│         Next.js 14 (React + TailwindCSS + Zustand)        │
└────────────────────────┬──────────────────────────────────┘
                         │ REST API
┌────────────────────────┬──────────────────────────────────┐
│                  FastAPI (Python)                          │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│  │ 路由层    │  │ AI 服务层     │  │ MCP 交互层           │ │
│  │ /api/v1  │  │ Claude/GPT   │  │ skills/mcp_server.py │ │
│  │          │  │ Whisper/TTS  │  │ (搜索/发帖/点赞...)   │ │
│  └──────────┘  └──────────────┘  └──────────────────────┘ │
│  ┌──────────────────────────────────────────────────────┐ │
│  │ Celery Worker (异步 — 视频/播客等耗时任务)            │ │
│  └──────────────────────────────────────────────────────┘ │
└────────────────────────┬──────────────────────────────────┘
                         │
          ┌──────────────┼──────────────┐
          ▼              ▼              ▼
      Redis          AI APIs     xiaohongshu MCP
   (缓存+队列)   (Claude/Whisper) (Python MCP/Chrome)
```

## 📁 项目目录结构

```
PosterAIAssistant/
├── frontend/                    # Next.js 前端
│   ├── app/                     # App Router 页面
│   │   ├── layout.tsx           # 根布局（侧边栏 + Topbar）
│   │   ├── page.tsx             # 首页（灵感发现）
│   │   ├── generate/            # 内容生成
│   │   ├── replicate/           # 内容复刻
│   │   ├── video-to-note/       # 视频转笔记
│   │   ├── book/                # 书籍拆解
│   │   ├── image-ai/            # 图片 AI
│   │   ├── digital-human/       # 数字人视频
│   │   ├── blog/                # 博客生成
│   │   ├── podcast/             # 播客生成
│   │   ├── video-script/        # 视频脚本
│   │   └── settings/            # 模型设置
│   ├── components/              # 可复用 UI 组件
│   │   ├── layout/              # Sidebar, Topbar, UserCard
│   │   ├── ui/                  # Card, Chip, Pill, Toast, Toggle...
│   │   └── canvas/              # Canvas 绘图组件
│   ├── lib/                     # 工具函数、API 客户端
│   ├── stores/                  # Zustand 状态管理
│   ├── tailwind.config.ts
│   └── package.json
│
├── backend/                     # FastAPI 后端
│   ├── app/
│   │   ├── main.py              # 应用入口
│   │   ├── config.py            # 环境变量与配置
│   │   ├── routers/             # API 路由模块
│   │   │   ├── config.py        # /api/v1/config/*
│   │   │   ├── content.py       # /api/v1/content/*
│   │   │   ├── inspire.py       # /api/v1/inspire/*
│   │   │   ├── replicate.py     # /api/v1/replicate/*
│   │   │   ├── media.py         # /api/v1/media/*
│   │   │   ├── book.py          # /api/v1/book/*
│   │   │   ├── blog.py          # /api/v1/blog/*
│   │   │   ├── podcast.py       # /api/v1/podcast/*
│   │   │   ├── video_script.py  # /api/v1/video-script/*
│   │   │   ├── image.py         # /api/v1/image/*
│   │   │   ├── publish.py       # /api/v1/publish/*
│   │   │   └── tasks.py         # /api/v1/tasks/*
│   │   ├── services/            # 业务逻辑层
│   │   │   ├── ai_service.py    # 统一 LLM 调用封装
│   │   │   ├── mcp_client.py    # 小红书 MCP 客户端
│   │   │   ├── whisper.py       # 语音转录
│   │   │   └── image_gen.py     # 图片生成
│   │   ├── tasks/               # Celery 异步任务
│   │   │   ├── celery_app.py
│   │   │   ├── video_tasks.py
│   │   │   └── podcast_tasks.py
│   │   └── models/              # Pydantic 数据模型
│   └── requirements.txt
│
├── skills/                      # 自动化引擎层 (MCP/Chrome)
│   ├── mcp_server.py            # MCP 核心服务端点
│   └── scripts/                 # Chrome 本地唤起/调试脚本
├── docs/                        # 开发文档
│   ├── architecture.md          # 系统架构设计
│   ├── api.md                   # 后端 API 接口文档
│   ├── frontend-components.md   # 前端组件规范
│   └── mcp-integration.md       # MCP 集成说明
├── .env.example                 # 环境变量模板
└── README.md
```

## 🚀 快速启动

### 前置依赖

- **Node.js** >= 18.0
- **Python** >= 3.10
- 一个有效的 **AI API Key**（Claude / OpenAI / 通义千问，至少一个）

### 1. 克隆项目

```bash
git clone https://github.com/your-org/PosterAIAssistant.git
cd PosterAIAssistant
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env，填入你的 API Key 等配置
```

### 3. 一键启动服务（Mac 本地环境）

你可以直接通过自动化脚本启动全栈服务（包含前端、后端与底层通信引擎）：

```bash
bash start.sh
```

这会自动唤起：
- **xiaohongshu MCP** 代理服务 (端口 18060, 基于 Python)
- **FastAPI 后端**主程序 (端口 8000)
- **Next.js 前端**开发服务器 (端口 3000)

> **注**：如果你有运行 Celery 异步任务的需求，建议运行前通过 `brew install redis` 安装本地 Redis。否则脚手架会自动降级禁用相关异步队列。

### 4. 手动独立拉起开发模式

如果需要观察日志或调试单个组件：

```bash
# 前端
cd frontend && npm run dev

# 后端
cd backend && source ../.venv/bin/activate && uvicorn app.main:app --reload

# MCP 服务调试（独立终端）
cd skills/scripts && source ../../.venv/bin/activate && python -c "from core.chrome_launcher import launch_chrome; launch_chrome()"
```

### 5. 访问应用

打开浏览器访问 `http://localhost:3000`

## 📄 开发文档

| 文档 | 说明 |
|------|------|
| [架构设计](docs/architecture.md) | 整体技术架构、前后端目录结构、数据流设计 |
| [API 接口](docs/api.md) | 全量后端 REST API 定义与错误码 |
| [前端组件](docs/frontend-components.md) | 从原型提炼的 UI 组件拆分与设计规范 |
| [MCP 集成](docs/mcp-integration.md) | 小红书 MCP 13 个 Tool 的映射与使用方式 |

## 📋 环境变量说明

参见 [.env.example](.env.example)。核心变量：

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `ANTHROPIC_API_KEY` | Claude API 密钥 | `sk-ant-xxxxx` |
| `OPENAI_API_KEY` | OpenAI API 密钥 (Whisper/DALL-E) | `sk-xxxxx` |
| `XHS_MCP_URL` | 小红书 MCP 服务地址 | `http://localhost:18060/mcp` |
| `REDIS_URL` | Redis 连接地址 | `redis://127.0.0.1:6379/0` |
| `XHS_EXTERNAL_CHROME` | 是否开启外部无痕寄生发文模式（抗风控增强） | `true` |
| `CHROME_CDP_HOST` | 外部 Chrome 所在 Host（指纹浏览器等外部连接） | `127.0.0.1` |
| `CHROME_CDP_PORT` | 外部 Chrome 开启的 Debug 端口 | `9222` |

## 📜 License

MIT License
