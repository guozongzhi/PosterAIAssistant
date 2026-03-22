'use client'

import { useState } from 'react'
import { useAppStore, ModelCategory, PlatformId } from '@/stores/appStore'
import { ModelBadge } from '../ui/ModelBadge'
import { Check } from 'lucide-react'
import clsx from 'clsx'

const titles: Record<string, string> = {
  inspire: '灵感发现',
  generate: '内容生成',
  replicate: '内容复刻',
  v2n: '视频转笔记',
  book: '书籍拆解',
  imgai: '图片 AI',
  dh: '数字人视频',
  blog: '博客生成',
  podcast: '播客生成',
  video_script: '视频脚本',
  settings: '模型与系统设置'
}

const PLATFORM_LABELS: Record<PlatformId, string> = {
  xiaohongshu: '小红书',
  douyin: '抖音',
  zhihu: '知乎',
  weibo: '微博'
}

const VIEW_TO_DOMAIN: Record<string, ModelCategory> = {
  inspire: 'llm',
  generate: 'copywriting',
  replicate: 'copywriting',
  v2n: 'copywriting',
  book: 'copywriting',
  imgai: 'image',
  dh: 'video',
  blog: 'copywriting',
  podcast: 'podcast',
  video_script: 'video',
  settings: 'llm'
}

export default function Topbar() {
  const { currentView, currentPlatform } = useAppStore()
  
  const currentDomain = VIEW_TO_DOMAIN[currentView] || 'llm'
  const platformLabel = PLATFORM_LABELS[currentPlatform]

  // 草稿保存模拟逻辑
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')

  const handleSaveDraft = () => {
    if (saveState !== 'idle') return
    setSaveState('saving')
    // 模拟存到云端的过程
    setTimeout(() => {
      setSaveState('saved')
      // 保持 2 秒后恢复初始状态
      setTimeout(() => {
        setSaveState('idle')
      }, 2000)
    }, 800)
  }

  return (
    <header className="h-[60px] flex items-center justify-between px-[24px] flex-shrink-0 bg-background z-10 border-b border-border-light shadow-sm">
      <div className="flex items-center gap-2">
        <span className="font-bold text-[18px] text-text-main tracking-tight">
          {titles[currentView] || '灵感发现'}
        </span>
        <div className="h-4 w-[1px] bg-border mx-1" />
        <span className="text-[12px] font-medium text-text-muted bg-bg-secondary px-2 py-0.5 rounded-md">
          {platformLabel}
        </span>
      </div>
      
      <div className="flex items-center gap-[16px]">
        {/* Dynamic Model Badge based on Domain - Hidden in Inspire view per user request */}
        {currentView !== 'inspire' && <ModelBadge category={currentDomain} />}
        
        {/* Primary Action Button - Hidden on Inspire view */}
        {currentView !== 'inspire' && (
          <button 
            onClick={handleSaveDraft}
            disabled={saveState !== 'idle'}
            className={clsx(
              "flex items-center justify-center h-[34px] px-[18px] text-white rounded-[10px] text-[13px] font-bold transition-all shadow-sm leading-none",
              saveState === 'idle' ? "bg-platform hover:bg-platform-hover active:scale-95 cursor-pointer" : "",
              saveState === 'saving' ? "bg-platform/70 cursor-wait" : "",
              saveState === 'saved' ? "bg-[#34C759] cursor-default" : ""
            )}
            style={{ width: saveState === 'saved' ? '120px' : '96px' }}
          >
            {saveState === 'idle' && '保存草稿'}
            {saveState === 'saving' && (
              <div className="flex items-center gap-1.5">
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>保存中...</span>
              </div>
            )}
            {saveState === 'saved' && (
              <div className="flex items-center gap-1.5 animate-in fade-in zoom-in">
                <Check className="w-4 h-4 stroke-[3]" />
                <span>已存草稿</span>
              </div>
            )}
          </button>
        )}
      </div>
    </header>
  )
}
