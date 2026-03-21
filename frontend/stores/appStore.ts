import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export type ModelCategory = 'copywriting' | 'podcast' | 'video' | 'image' | 'llm'

export interface ModelConfig {
  id: string
  name: string
  provider: string
  icon: string
  color: string
}

interface AppState {
  currentView: string
  sidebarCollapsed: boolean
  user: any | null
  selectedInspireItem: any | null
  modelConfigs: Record<ModelCategory, ModelConfig>
  setCurrentView: (view: string) => void
  toggleSidebar: () => void
  setUser: (user: any) => void
  setSelectedInspireItem: (item: any) => void
  setModelConfig: (category: ModelCategory, config: ModelConfig) => void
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
    (set) => ({
      currentView: 'inspire',
      sidebarCollapsed: false,
      user: null,
      selectedInspireItem: null,
      modelConfigs: DEFAULT_MODELS,
      setCurrentView: (view) => set({ currentView: view }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setUser: (user) => set({ user }),
      setSelectedInspireItem: (item) => set({ selectedInspireItem: item }),
      setModelConfig: (category, config) => set((state) => ({
        modelConfigs: { ...state.modelConfigs, [category]: config }
      })),
    }),
    {
      name: 'poster-ai-storage', // 存储名称
      storage: createJSONStorage(() => localStorage), // 使用 localStorage
    }
  )
)
