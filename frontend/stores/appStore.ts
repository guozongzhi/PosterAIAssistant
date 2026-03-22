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
  anthropic: { icon: '🟢', color: '#D4F0E5' },
  openai: { icon: '💙', color: '#D8EBFF' },
  custom: { icon: '⚙️', color: '#E0E0E0' },
}

interface AppState {
  currentView: string
  sidebarCollapsed: boolean
  currentPlatform: PlatformId
  accounts: Record<PlatformId, PlatformAccount | null>
  selectedInspireItem: any | null
  modelConfigs: Record<ModelCategory, ModelConfig>
  modelConfigsLoaded: boolean
  setCurrentView: (view: string) => void
  toggleSidebar: () => void
  setCurrentPlatform: (platform: PlatformId) => void
  updateAccount: (platform: PlatformId, account: Partial<PlatformAccount> | null) => void
  setSelectedInspireItem: (item: any) => void
  setModelConfig: (category: ModelCategory, config: ModelConfig) => void
  loadModelConfigsFromBackend: () => Promise<void>
}

const DEFAULT_MODELS: Record<ModelCategory, ModelConfig> = {
  copywriting: { id: 'claude', name: 'Claude Sonnet 3.5', provider: 'Anthropic', icon: '🟢', color: '#D4F0E5' },
  podcast: { id: 'gpt4o', name: 'GPT-4o', provider: 'OpenAI', icon: '💙', color: '#D8EBFF' },
  video: { id: 'claude', name: 'Claude Sonnet 3.5', provider: 'Anthropic', icon: '🟢', color: '#D4F0E5' },
  image: { id: 'flux', name: 'Flux.1 Pro', provider: 'BFL', icon: '✨', color: '#E8DFF5' },
  llm: { id: 'qwen', name: '通义千问 Max', provider: 'Alibaba', icon: '🔶', color: '#FFE8D0' },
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
       * 从后端 /config/models API 加载真实的模型配置到 Store。
       * 后端返回的是脱敏摘要（不含 API Key），用于前端展示模型名/provider 等信息。
       * 调用失败时静默降级，保留本地默认值。
       */
      loadModelConfigsFromBackend: async () => {
        try {
          const response: any = await ConfigService.getModelConfigs()
          const data = response.data || response
          if (!data) return

          const domains: ModelCategory[] = ['copywriting', 'podcast', 'video', 'image', 'llm']
          const updated = { ...get().modelConfigs }

          for (const domain of domains) {
            const cfg = data[domain]
            if (cfg && cfg.model) {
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
    }),
    {
      name: 'poster-ai-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
)
