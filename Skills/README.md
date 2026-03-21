# Skills - 平台技能扩展包

本目录承载 Poster AI 助理接入各内容平台的 **MCP (Model Context Protocol)** 交互逻辑。

## 当前技能

### 🔴 小红书 (Xiaohongshu)
基于 [xpzouying/xiaohongshu-mcp](https://github.com/xpzouying/xiaohongshu-mcp) 开源项目，通过 `go-rod` 驱动 Chromium 无头浏览器实现以下能力：

| 能力 | MCP 工具名 | 说明 |
|:---|:---|:---|
| 登录管理 | `check_login_status` / `get_login_qrcode` | 扫码登录与状态检查 |
| 内容发布 | `publish_content` / `publish_with_video` | 图文/视频发布（含定时） |
| 内容发现 | `list_feeds` / `search_feeds` / `get_feed_detail` | 首页推荐、搜索与详情 |
| 社交互动 | `like_feed` / `favorite_feed` / `post_comment_to_feed` | 点赞、收藏、评论 |
| 用户信息 | `user_profile` / `user_sync` / `user_logout` | 主页数据、同步与登出 |

## 目录结构

```
Skills/
├── main.go              # 入口（MCP 服务启动）
├── mcp_server.go        # MCP 工具注册与协议适配
├── mcp_handlers.go      # 业务 Handler
├── service.go           # 核心业务逻辑
├── types.go             # DTO 结构体
├── browser/             # Chromium 浏览器工厂
├── configs/             # 全局配置（headless / 路径）
├── cookies/             # Cookie 持久化
├── pkg/                 # 工具包（图片下载 / 标题校验）
├── xiaohongshu/         # 小红书协议层（登录 / 发布 / 搜索）
├── Dockerfile           # 生产镜像（Ubuntu + Chromium）
└── go.mod / go.sum      # Go 依赖管理
```

## 本地运行

```bash
# macOS 本地调试（使用系统 Chrome）
cd Skills
go run . -headless=false -bin="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

# Docker 容器化运行
docker-compose up xiaohongshu-mcp
```

## 扩展新技能

未来如需接入抖音、B站等平台，建议：
1. 在 `Skills/` 下新建独立子目录（如 `douyin/`）
2. 复用 `browser/` 和 `cookies/` 通用模块
3. 在 `docker-compose.yml` 中新增对应的服务定义
