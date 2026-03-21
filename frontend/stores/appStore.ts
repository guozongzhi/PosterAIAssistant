import { create } from 'zustand'

interface AppState {
  currentView: string
  sidebarCollapsed: boolean
  user: any | null
  setCurrentView: (view: string) => void
  toggleSidebar: () => void
  setUser: (user: any) => void
}

export const useAppStore = create<AppState>((set) => ({
  currentView: 'inspire',
  sidebarCollapsed: false,
  user: null,
  setCurrentView: (view) => set({ currentView: view }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setUser: (user) => set({ user }),
}))
