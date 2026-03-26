import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { ConfigService } from '@/services/api'

export type ModelCategory = 'copywriting' | 'podcast' | 'video' | 'image' | 'llm'
export type PlatformId = 'xiaohongshu' | 'douyin' | 'zhihu' | 'weibo'

export interface ModelConfig {
  id: string
  name: string
  provider: string
  icon: string
  color: string
}

export interface PlatformAccount {
  id: string
  nickname: string
  avatar: string
  isConnected: boolean
  isSyncing: boolean
  details?: any
}

// provider → 显示信息的映射
const PROVIDER_DISPLAY: Record<string, { icon: string; color: string }> = {
  // 海外兼容
  anthropic: { icon: '🟢', color: '#D4F0E5' },
  openai: { icon: '💙', color: '#D8EBFF' },
  google: { icon: '🌟', color: '#D6E4FF' },
  // 国内主力
  volcengine: { icon: '🌋', color: '#FFE8D0' },
  alibaba: { icon: '☁️', color: '#FFE0CC' },
  baidu: { icon: '🐾', color: '#D8E8FF' },
  moonshot: { icon: '🌙', color: '#E8E0F5' },
  deepseek: { icon: '🐳', color: '#E0F0E8' },
  zhipu: { icon: '🧠', color: '#E8DFF5' },
  minimax: { icon: '🪀', color: '#FFDCE5' },
  tencent: { icon: '🐧', color: '#D0F0FF' },
  baichuan: { icon: '🌊', color: '#FFE4D6' },
  custom: { icon: '⚙️', color: '#E0E0E0' },
}

// 每个业务域可选模型列表（供 Popover 选择器使用）
export const MODEL_OPTIONS: Record<ModelCategory, ModelConfig[]> = {
  copywriting: [
    { id: 'doubao-pro-32k', name: 'Doubao Pro 32K', provider: 'volcengine', icon: '🌋', color: '#FFE8D0' },
    { id: 'qwen-max', name: '通义千问 Max', provider: 'alibaba', icon: '☁️', color: '#FFE0CC' },
    { id: 'moonshot-v1-32k', name: 'Kimi 32K', provider: 'moonshot', icon: '🌙', color: '#E8E0F5' },
    { id: 'glm-4-plus', name: 'GLM 4 Plus', provider: 'zhipu', icon: '🧠', color: '#E8DFF5' },
    { id: 'abab6.5s-chat', name: 'MiniMax 6.5s', provider: 'minimax', icon: '🪀', color: '#FFDCE5' },
    { id: 'hunyuan-pro', name: '混元 Pro', provider: 'tencent', icon: '🐧', color: '#D0F0FF' },
    { id: 'deepseek-chat', name: 'DeepSeek V3', provider: 'deepseek', icon: '🐳', color: '#E0F0E8' },
    { id: 'gpt-4o', name: 'GPT-4o', provider: 'openai', icon: '💙', color: '#D8EBFF' },
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', provider: 'google', icon: '🌟', color: '#D6E4FF' },
  ],
  podcast: [
    { id: 'doubao-pro-32k', name: 'Doubao Pro 32K', provider: 'volcengine', icon: '🌋', color: '#FFE8D0' },
    { id: 'qwen-max', name: '通义千问 Max', provider: 'alibaba', icon: '☁️', color: '#FFE0CC' },
    { id: 'moonshot-v1-32k', name: 'Kimi 32K', provider: 'moonshot', icon: '🌙', color: '#E8E0F5' },
    { id: 'abab6.5s-chat', name: 'MiniMax 6.5s (Audio)', provider: 'minimax', icon: '🪀', color: '#FFDCE5' },
    { id: 'gpt-4o', name: 'GPT-4o (Voice)', provider: 'openai', icon: '💙', color: '#D8EBFF' },
  ],
  video: [
    { id: 'doubao-pro-32k', name: 'Doubao Pro 32K', provider: 'volcengine', icon: '🌋', color: '#FFE8D0' },
    { id: 'qwen-vl-max', name: '通义千问 VL Max', provider: 'alibaba', icon: '☁️', color: '#FFE0CC' },
    { id: 'glm-4v', name: 'GLM 4V', provider: 'zhipu', icon: '🧠', color: '#E8DFF5' },
    { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'anthropic', icon: '🟢', color: '#D4F0E5' },
  ],
  image: [
    { id: 'flux-pro', name: 'Flux.1 Pro', provider: 'custom', icon: '⚙️', color: '#E8DFF5' },
    { id: 'wanx-v1', name: '通义万相', provider: 'alibaba', icon: '☁️', color: '#FFE0CC' },
    { id: 'cogview-3', name: 'CogView-3', provider: 'zhipu', icon: '🧠', color: '#E8DFF5' },
    { id: 'hunyuan-dit', name: '混元 DiT', provider: 'tencent', icon: '🐧', color: '#D0F0FF' },
    { id: 'dalle-3', name: 'DALL·E 3', provider: 'openai', icon: '💙', color: '#D8EBFF' },
  ],
  llm: [
    { id: 'doubao-pro-32k', name: 'Doubao Pro 32K', provider: 'volcengine', icon: '🌋', color: '#FFE8D0' },
    { id: 'qwen-max', name: '通义千问 Max', provider: 'alibaba', icon: '☁️', color: '#FFE0CC' },
    { id: 'moonshot-v1-32k', name: 'Kimi 32K', provider: 'moonshot', icon: '🌙', color: '#E8E0F5' },
    { id: 'glm-4-plus', name: 'GLM 4 Plus', provider: 'zhipu', icon: '🧠', color: '#E8DFF5' },
    { id: 'deepseek-chat', name: 'DeepSeek V3', provider: 'deepseek', icon: '🐳', color: '#E0F0E8' },
    { id: 'ernie-4-turbo', name: '文心 4.0 Turbo', provider: 'baidu', icon: '🐾', color: '#D8E8FF' },
    { id: 'abab6.5s-chat', name: 'MiniMax 6.5s', provider: 'minimax', icon: '🪀', color: '#FFDCE5' },
    { id: 'hunyuan-pro', name: '混元 Pro', provider: 'tencent', icon: '🐧', color: '#D0F0FF' },
    { id: 'baichuan-3-turbo', name: 'Baichuan 3 Turbo', provider: 'baichuan', icon: '🌊', color: '#FFE4D6' },
    { id: 'gpt-4o', name: 'GPT-4o', provider: 'openai', icon: '💙', color: '#D8EBFF' },
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', provider: 'google', icon: '🌟', color: '#D6E4FF' },
    { id: 'claude-3-opac', name: 'Claude 3 Opus', provider: 'anthropic', icon: '🟢', color: '#D4F0E5' },
  ],
}

interface AppState {
  currentView: string
  sidebarCollapsed: boolean
  currentPlatform: PlatformId
  accounts: Record<PlatformId, PlatformAccount | null>
  selectedInspireItem: any | null
  modelConfigs: Record<ModelCategory, ModelConfig>
  modelConfigsLoaded: boolean
  activeCategories: string[]
  setCurrentView: (view: string) => void
  toggleSidebar: () => void
  setCurrentPlatform: (platform: PlatformId) => void
  updateAccount: (platform: PlatformId, account: Partial<PlatformAccount> | null) => void
  setSelectedInspireItem: (item: any) => void
  setModelConfig: (category: ModelCategory, config: ModelConfig) => void
  loadModelConfigsFromBackend: () => Promise<void>
  updateActiveCategories: (categories: string[]) => void
  checkAccountStatus: () => Promise<void>
}

const DEFAULT_MODELS: Record<ModelCategory, ModelConfig> = {
  copywriting: { id: 'doubao-pro-32k', name: 'Doubao Pro 32K', provider: 'volcengine', icon: '🌋', color: '#FFE8D0' },
  podcast: { id: 'doubao-pro-32k', name: 'Doubao Pro 32K', provider: 'volcengine', icon: '🌋', color: '#FFE8D0' },
  video: { id: 'doubao-pro-32k', name: 'Doubao Pro 32K', provider: 'volcengine', icon: '🌋', color: '#FFE8D0' },
  image: { id: 'flux-pro', name: 'Flux.1 Pro', provider: 'custom', icon: '✨', color: '#E8DFF5' },
  llm: { id: 'doubao-pro-32k', name: 'Doubao Pro 32K', provider: 'volcengine', icon: '🌋', color: '#FFE8D0' },
}

const DEFAULT_ACCOUNTS: Record<PlatformId, PlatformAccount | null> = {
  xiaohongshu: null,
  douyin: null,
  zhihu: null,
  weibo: null,
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentView: 'inspire',
      sidebarCollapsed: false,
      currentPlatform: 'xiaohongshu',
      accounts: DEFAULT_ACCOUNTS,
      selectedInspireItem: null,
      modelConfigs: DEFAULT_MODELS,
      modelConfigsLoaded: false,
      activeCategories: ["全部", "推荐", "穿搭", "美食", "彩妆", "影视", "职场", "萌宠", "数码"],
      setCurrentView: (view) => set({ currentView: view }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setCurrentPlatform: (platform) => set({ currentPlatform: platform }),
      updateAccount: (platform, account) => set((state) => {
        if (account === null) {
          return { accounts: { ...state.accounts, [platform]: null } }
        }
        const existing = state.accounts[platform] || { id: '', nickname: '', avatar: '', isConnected: false, isSyncing: false }
        return {
          accounts: { ...state.accounts, [platform]: { ...existing, ...account } }
        }
      }),
      setSelectedInspireItem: (item) => set({ selectedInspireItem: item }),
      setModelConfig: (category, config) => set((state) => ({
        modelConfigs: { ...state.modelConfigs, [category]: config }
      })),

      /**
       * 从后端 /config/models API 加载真实的模型配置状态。
       * 只有当后端明确提供了可用的 api_key 配置时，才更新对应域；
       * 否则保留前端的 DEFAULT_MODELS （支持 Popover 手动指定）。
       */
      loadModelConfigsFromBackend: async () => {
        try {
          const response: any = await ConfigService.getModelConfigs()
          const data = response.data || response
          if (!data) {
            set({ modelConfigsLoaded: true })
            return
          }

          const domains: ModelCategory[] = ['copywriting', 'podcast', 'video', 'image', 'llm']
          const updated = { ...get().modelConfigs }

          for (const domain of domains) {
            const cfg = data[domain]
            // 仅在后端该领域有有效配置（has_endpoint 或 has_key）时，才应用后端状态，否则保留前端选择
            if (cfg && cfg.model && (cfg.has_key || cfg.has_endpoint)) {
              const display = PROVIDER_DISPLAY[cfg.provider] || { icon: '🤖', color: '#F0F0F0' }
              updated[domain] = {
                id: cfg.model,
                name: cfg.model,
                provider: cfg.provider,
                icon: display.icon,
                color: display.color,
              }
            }
          }

          set({ modelConfigs: updated, modelConfigsLoaded: true })
        } catch (err) {
          console.warn('从后端加载模型配置失败，使用本地默认值', err)
          set({ modelConfigsLoaded: true })
        }
      },
      updateActiveCategories: (categories) => set({ activeCategories: categories }),
      
      /**
       * 检查并同步当前平台的用户登录状态
       */
      checkAccountStatus: async () => {
        const { currentPlatform, updateAccount } = get()
        try {
          const { MCPService } = await import('@/services/api')
          const res: any = await MCPService.getMyProfile()
          // 必须显式检查 isConnected/logged_in 字段，而非仅凭 res.data 的 truthiness
          // 因为后端未登录时也会返回 200 + {isConnected: false}
          const data = res.data
          const isActuallyConnected = data && (data.isConnected === true || data.logged_in === true)
          
          if (res.code === 200 && isActuallyConnected) {
            updateAccount(currentPlatform, {
              nickname: data.nickname || data.user_id,
              avatar: data.avatar,
              isConnected: true,
              details: data
            })
          } else {
            // 后端明确返回未登录或无有效数据
            updateAccount(currentPlatform, null)
          }
        } catch (err) {
          console.warn('检查用户状态失败:', err)
          updateAccount(currentPlatform, null)
        }
      },
    }),
    {
      name: 'poster-ai-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
)
