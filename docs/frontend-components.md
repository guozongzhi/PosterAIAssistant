# 前端 UI/UX 组件库规范 (Frontend Components)

基于 TailwindCSS + React，将原型中的 CSS 手写代码深度组件化，服务于后续的全局维护。

## 1. 基础原子组件 (ATOMS)

此层级为不具备业务逻辑的哑组件 (Dumb Components)，通常被放入 `frontend/components/ui/` 目录中。

- **`Button`**: 融合原型中的 `.btn`, `.btn-primary`, `.btn-ghost`，封装带 loading态 和 Icon 前缀的能力。
- **`Card`**: 具有统一圆角与阴影的容器，含 `<CardHeader>`, `<CardBody>`, `<CardActions>` 等子组件抽象。
- **`Chip` / `Tag`**: 小号药丸形状文本组件，含可关闭、可选中的变体 (`.platform-chip`, `.tag-chip`)。
- **`Toast` (Hooks)**: 全局顶部的通知块封装。需要配合 Zustand 提供统一下拉交互逻辑。
- **`Spinner` / `Loader`**: 在各卡片中心或者按钮内部显示挂起的 loading 组件 (`.spinner`)。

## 2. 复合业务组件 (MOLECULES)

组合不同原子构成的具有初等业务逻辑的片段，存放于 `frontend/components/business/` 或类似位置。

- **`SeoGrid`**: 文章生成后展示字数、阅读时长、SEO得分的卡片容器 (`.seo-grid`)。
- **`TimelineTrack`**: 视频脚本时间轴的进度可视化指示器。
- **`MusicRow`**: 播客背景音乐带图标与介绍的复合选项栏 (`.music-row`)。
- **`ScriptSegment`**: 剧本对话分段显示及不同发音角色的徽章体系 (`.script-segment`)。
- **`VideoShotCard`**: 带有图文分镜、机位及时间节点的左图右文复合卡片。

## 3. 布局与容器组件 (ORGANISMS)

决定页面整体 Layout 的大区块，集中在 `frontend/components/layout/` 目录下。

- **`Sidebar`**: 左侧大面积导航，负责读取全局 Zustand 当前激活视窗并调度应用级 Router。
- **`Topbar`**: 右侧顶部操作大盘，携带“模型设置”、“当前模块标题”等操作项。
- **`PromptPanel` (通用左列)**: 标准的左侧设置输入板块，供 11 个工具页复用结构。
- **`PreviewPanel` (通用右列)**: 标准的右侧成果预览板块。

## 4. Canvas 特效块 (CANVAS)

原 HTML 代码中的特殊图形（例如：人物 Avatar 圆形截片组合画法、播客渐变带字样封面、极光渐变风格封面）封装在独立 `frontend/components/canvas/` 目录下。结合 React `useEffect` 挂载绘制：
- `<DynamicAvatarSeed seed={...} colorPreset={...} />`
- `<PodcastGradientCover title={...} />`
- `<AIImageGrid images={...} />`

## 5. 组件级状态 (Store)
全局 `Zustand` state 主要涵盖：
1. `navState`: `currentView`, `sidebarCollapsed` (当前选中模块、边栏折叠)。
2. `configState`: `apiKeys`, `activeModel` (当前保存的大模型秘钥、提供商)。
3. `userState`: 用户当日剩余生成额度统计功能 (可选)。
