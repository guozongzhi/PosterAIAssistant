// 通用的 API 响应体
export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

// 模型设置
export interface SetModelConfigRequest {
  model_provider: string
  api_key: string
  api_endpoint?: string
  max_tokens: number
  temperature: number
}

// 异步任务响应
export interface TaskStatusResponse<T = any> {
  task_id: string
  status: 'processing' | 'completed' | 'failed'
  progress: number
  result?: T
}

// 小红书 MCP Feed 项（规范化结构）
export interface MCPFeedItem {
  feed_id: string
  xsec_token: string
  title: string
  cover_url: string
  author_name: string
  author_avatar: string
  likes: number
  note_type: 'normal' | 'video' | string
}

// --- 内容生成视图 ---
export interface GeneratePostRequest {
  topic: string
  style: string
  length: 'short' | 'medium' | 'long'
  auto_tags: boolean
  hit_elements: boolean
  system_prompt?: string
  reference_context?: string
}

export interface SearchContextResponse {
  context_string: string
  references: { title: string; likes: string | number; desc: string }[]
}

export interface GeneratePostResponse {
  predict_score: number
  word_count: number
  title: string
  body: string
  tags: string[]
  images_suggestions: string[]
}

// --- 内容复刻视图 ---
export interface ReplicatePostRequest {
  url_or_id: string
  focus_aspect: string
}

// --- 视频脚本视图 ---
export interface VideoScriptShot {
  shot_num: number
  time_range: string
  title: string
  narration: string
  shot_desc: string
  camera: string
  mood: string
}

export interface VideoScriptResponse {
  total_duration: string
  completion_rate_predict: number
  shots: VideoScriptShot[]
}
