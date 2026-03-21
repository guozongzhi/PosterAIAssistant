# 小红书 MCP 桥接与集成指南 (MCP Integration)

MCP (Model Context Protocol) 是一种新型的上下文和工具调用规约。本项目放弃直接通过 Python Playwright 抓取小红书节点或开发浏览器插件的方法，转而基于已部署好的 Go 版 `xiaohongshu-mcp` 客户端。后端 FastAPI 与其通过标准 MCP 协议通信。

## 1. 核心运行逻辑

1. 需要通过二进制拉起 `xiaohongshu-mcp` 的独立进程（暴露于 `http://localhost:18060/mcp`）。
2. 在该模块所在宿主机运行配套环境下的登录 (`xiaohongshu-login`)，完成扫码鉴权机制。
3. Python 端的 MCP Client 通过 httpx 或 MCP SDK 进行远程调取该 18060 端口的各个 Tool 接口。

## 2. 核心 Tool 映射使用表

本应用（Poster AI Assistant）的 11 个视图主要用到以下 MCP Tool 进行数据填充：

### A. 灵感发现场景
- **Tool名**：`list_feeds`
- **挂载页面**：「灵感发现」主页瀑布流
- **说明**：定期请求以获取最新热推（推荐页小红书瀑布数据）。
- **优化要求**：将结果丢入 Redis，过期时间设定 30 分钟。减少对主号的频控封禁。

### B. 热点检索与选题场景
- **Tool名**：`search_feeds` 
- **挂载页面**：「灵感发现」搜索框页 / 「书籍拆解」信息输入辅助
- **说明**：通过前端搜索关键词触发调用检索小红书同类帖子，可传入排序方式（最热/综合）。

### C. 爆款拆解重写场景
- **Tool名**：`get_feed_detail`
- **挂载页面**：「内容复刻」视图
- **说明**：获取小红书的帖子详细文字结构、标题、作者及最高亮评论信息。用于提取出来送入 Claude 中进行对齐微调重写。
- **防封控策略**：需要结合缓存并保持查询限速。

### D. 发布与互动场景 (按需或二期实现)
虽然原型主要提供“AI 编辑辅助流”，但是借由此 MCP 接口可将最终定稿直发上线。
- **发图文 API**：`publish_content`
- **发视频 API**：`publish_with_video`
- **数据跟踪 API**：`user_profile` (观测粉丝量和笔记情况)
- **运营动作 API**：`like_feed`, `favorite_feed`, `post_comment_to_feed` 
> 上述 D 栏 API 在当前 MVP 阶段暂时挂起作为系统能力储备，前三阶段我们重点攻克的内容产出流（AI侧）。

## 3. 返回体特殊处理事项

因为小红书针对图片做过防盗链或特殊 Base64 处理，所以在 `xiaohongshu-mcp` 中，返回的某些贴文封面可能会存在加载异常情况。需要在前端请求时做防盗链解除策略（如添加 `<meta name="referrer" content="no-referrer" />`，或者建立服务端的中转代理接口 `/api/v1/image/proxy`）。
