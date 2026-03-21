import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { ConfigService } from '@/services/api'

export type ModelCategory = 'copywriting' | 'podcast' | 'video' | 'image' | 'llm'

export interface ModelConfig {
  id: string
  name: string
  provider: string
  icon: string
  color: string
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
  user: any | null
  selectedInspireItem: any | null
  modelConfigs: Record<ModelCategory, ModelConfig>
  modelConfigsLoaded: boolean
  setCurrentView: (view: string) => void
  toggleSidebar: () => void
  setUser: (user: any) => void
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

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentView: 'inspire',
      sidebarCollapsed: false,
      user: null,
      selectedInspireItem: null,
      modelConfigs: DEFAULT_MODELS,
      modelConfigsLoaded: false,
      setCurrentView: (view) => set({ currentView: view }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setUser: (user) => set({ user }),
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
