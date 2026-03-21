'use client'

import { useAppStore } from '@/stores/appStore'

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
  settings: '模型设置'
}

export default function Topbar() {
  const { currentView } = useAppStore()

  return (
    <header className="h-[60px] flex items-center justify-between px-[24px] flex-shrink-0 bg-background z-10 border-b border-border-light shadow-sm">
      <div className="flex items-center font-bold text-[18px] text-text-main tracking-tight">
        {titles[currentView] || '灵感发现'}
      </div>
      
      <div className="flex items-center gap-[12px]">
        {/* Model Badge */}
        <div className="flex items-center h-[30px] px-[12px] bg-[#F5F5F5] border border-[#E0E0E0] rounded-full">
          <span className="text-[#10A37F] mr-[6px] text-[15px] leading-none mb-[2px]">✦</span>
          <span className="text-[12px] font-semibold text-[#333]">Claude 3.5 Sonnet</span>
        </div>
        
        {/* Primary Action Button */}
        <button className="flex items-center justify-center h-[32px] px-[16px] bg-primary text-white rounded-[8px] text-[13px] font-semibold hover:bg-[#E61E38] transition-colors shadow-sm">
          保存草稿
        </button>
      </div>
    </header>
  )
}
