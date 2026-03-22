'use client'

import { useAppStore, ModelCategory, PlatformId } from '@/stores/appStore'
import { ModelBadge } from '../ui/ModelBadge'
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
        {/* Dynamic Model Badge based on Domain */}
        <ModelBadge category={currentDomain} />
        
        {/* Primary Action Button - Uses Platform Color */}
        <button className="flex items-center justify-center h-[34px] px-[18px] bg-platform text-white rounded-[10px] text-[13px] font-bold hover:bg-platform-hover transition-all shadow-sm active:scale-95 leading-none">
          保存草稿
        </button>
      </div>
    </header>
  )
}
