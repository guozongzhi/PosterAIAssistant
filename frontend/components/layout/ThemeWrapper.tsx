'use client'

import { useEffect } from 'react'
import { useAppStore } from '@/stores/appStore'

export function ThemeWrapper({ children }: { children: React.ReactNode }) {
  const { currentPlatform, checkAccountStatus, loadModelConfigsFromBackend } = useAppStore()

  useEffect(() => {
    // 初始化同步：负载模型配置 & 核对平台登录态
    loadModelConfigsFromBackend()
    checkAccountStatus()
  }, [currentPlatform]) // 切换平台时也主动核对一次

  // 通过 data-platform 属性注入全局平台上下文，配合 globals.css 实现主题色切换
  return (
    <div data-platform={currentPlatform} className="contents">
      {children}
    </div>
  )
}
