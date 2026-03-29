import axios from 'axios'
import type { 
  GeneratePostRequest, 
  GeneratePostResponse, 
  ApiResponse, 
  MCPFeedItem, 
  ReplicatePostRequest 
} from '@/types/api'

// 基于环境变量配置的后端通信基地址
// 超时设为 300 秒，兼容大模型长文推理及自动化发布（包含多图上传及发布后校验）的慢响应场景
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1',
  timeout: 300000,
})

// 请求拦截器处理统一态
apiClient.interceptors.request.use((config) => {
  return config
})

// 响应拦截器直接抽取 data (去除 axios 的 data wrapper)
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('API Error:', error)
    return Promise.reject(error)
  }
)

export const ContentService = {
  /** 独立搜索前置上下文（RAG） */
  searchContext(topic: string): Promise<ApiResponse<import('@/types/api').SearchContextResponse>> {
    return apiClient.post('/content/search-context', { topic })
  },
  /** 内容生成 */
  generatePost(data: GeneratePostRequest): Promise<ApiResponse<GeneratePostResponse>> {
    return apiClient.post('/content/generate-post', data)
  },
  /** 局部定向润色 */
  polishText(text: string, instruction?: string): Promise<ApiResponse<{text: string}>> {
    return apiClient.post('/content/polish', { text, instruction })
  },
  /** 发布至平台 */
  publishPost(data: any): Promise<ApiResponse<any>> {
    return apiClient.post('/content/publish', data)
  },
  /** 保存为草稿 */
  saveDraft(data: any): Promise<ApiResponse<any>> {
    return apiClient.post('/content/save-draft', data)
  },
  /** 获取默认系统提示词 */
  getDefaultPrompt(): Promise<ApiResponse<{prompt: string}>> {
    return apiClient.get('/content/default-prompt')
  },
  /** 上传本地图片 */
  async uploadImage(file: File): Promise<ApiResponse<{url: string; filename: string}>> {
    const formData = new FormData()
    formData.append('file', file)
    return apiClient.post('/content/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
  /** 多渠道智能搜图 */
  searchImages(keyword: string, count: number = 4, useAi: boolean = false): Promise<ApiResponse<{images: {url: string; source: string}[]}>> {
    return apiClient.post('/content/search-images', { keyword, count, use_ai: useAi })
  }
}

export const MCPService = {
  /** 灵感发现热榜 */
  getInspireFeed(category: string = "全部"): Promise<ApiResponse<MCPFeedItem[]>> {
    return apiClient.get('/mcp/inspire-feed', { params: { category } })
  },
  /** 内容复刻 */
  replicatePost(data: ReplicatePostRequest): Promise<ApiResponse<any>> {
    return apiClient.post('/mcp/replicate', data)
  },
  /** 获取我的信息 */
  getMyProfile(): Promise<ApiResponse<any>> {
    return apiClient.get('/mcp/user/me')
  },
  /** 检查登录状态 */
  checkLoginStatus(): Promise<ApiResponse<any>> {
    return apiClient.get('/mcp/login/status')
  },
  /** 获取登录二维码 */
  getLoginQrcode(): Promise<ApiResponse<any>> {
    return apiClient.get('/mcp/login/qrcode')
  },
  /** 退出登录 */
  logout(): Promise<ApiResponse<any>> {
    return apiClient.post('/mcp/user/logout')
  },
  /** 同步个人信息 */
  syncProfile(): Promise<ApiResponse<any>> {
    return apiClient.post('/mcp/user/sync')
  },
  /** 手动导入 Cookie */
  importCookies(cookieString: string): Promise<ApiResponse<any>> {
    return apiClient.post('/mcp/login/cookies', { cookie_string: cookieString })
  },
  /** 发送手机验证码（登录第一步） */
  sendCode(phone: string): Promise<ApiResponse<any>> {
    return apiClient.post('/mcp/login/send-code', { phone })
  },
  /** 提交验证码完成登录（登录第二步） */
  verifyCode(code: string): Promise<ApiResponse<any>> {
    return apiClient.post('/mcp/login/verify-code', { code })
  }
}

export const ConfigService = {
  /** 获取全域模型配置摘要（脱敏） */
  getModelConfigs(): Promise<ApiResponse<any>> {
    return apiClient.get('/config/models')
  },
  /** 测试指定领域的模型连通性 */
  testModelConnection(domain: string): Promise<ApiResponse<any>> {
    return apiClient.post('/config/models/test', { domain })
  },
  /** 向后端热保存覆盖的定制配置 */
  saveModelConfig(data: any): Promise<ApiResponse<any>> {
    return apiClient.post('/config/models/save', data)
  },
}

// TODO: 提供其他9个接口的导出映射...
