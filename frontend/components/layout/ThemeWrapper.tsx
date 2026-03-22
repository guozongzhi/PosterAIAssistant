'use client'

import { useAppStore } from '@/stores/appStore'

export function ThemeWrapper({ children }: { children: React.ReactNode }) {
  const { currentPlatform } = useAppStore()

  // 通过 data-platform 属性注入全局平台上下文，配合 globals.css 实现主题色切换
  return (
    <div data-platform={currentPlatform} className="contents">
      {children}
    </div>
  )
}
