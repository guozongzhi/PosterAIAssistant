'use client'

import React, { useState, useEffect } from 'react'
import { Sparkles, CheckCircle2, Loader2, Save, Sun, Moon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useAppStore } from '@/stores/appStore'
import { ModelBadge } from '@/components/ui/ModelBadge'

export function Topbar() {
  const { currentView } = useAppStore()
  const { theme, setTheme } = useTheme()
  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(true)
  const [mounted, setMounted] = useState(false)

  // 模拟自动保存逻辑，仅在真正的内容视图中演示
  useEffect(() => {
    setMounted(true)
    if (['settings', 'inspire'].includes(currentView)) {
      setSaved(true)
      return
    }
    
    // 假设切换视图时触发保存指示器重置
    setSaved(false)
    const timer = setTimeout(() => {
      handleSave()
    }, 2000)
    return () => clearTimeout(timer)
  }, [currentView])

  const handleSave = () => {
    if (saved) return
    setIsSaving(true)
    setTimeout(() => {
      setIsSaving(false)
      setSaved(true)
    }, 800)
  }

  const getViewTitle = () => {
    switch (currentView) {
      case 'inspire': return '灵感发现'
      case 'generate': return '图文创作'
      case 'blog': return '长文生成'
      case 'podcast': return '播客脚本'
      case 'video_script': return '视频脚本'
      case 'image_ai': return '图片生成'
      case 'digital_human': return '数字人视频'
      case 'replicate': return '爆款对标'
      case 'video_to_notes': return '视频转笔记'
      case 'book_breakdown': return '拆书稿生成'
      case 'settings': return '工作流引擎配置'
      default: return '工作台'
    }
  }

  const getActiveModelCategory = () => {
    switch (currentView) {
      case 'generate':
      case 'blog':
      case 'replicate':
      case 'video_to_notes':
      case 'book_breakdown': 
        return 'copywriting'
      case 'podcast': return 'podcast'
      case 'video_script': return 'video'
      case 'image_ai': return 'image'
      case 'digital_human': return 'video'
      case 'settings':
      case 'inspire':
      default:
        return null
    }
  }

  const activeCategory = getActiveModelCategory()

  return (
    <header className="h-[64px] glass-panel border-b-0 border-border/50 px-6 flex items-center justify-between shrink-0 sticky top-0 z-40 transition-all rounded-b-xl mx-4 mt-2">
      <div className="flex items-center gap-4">
        <h1 className="text-[18px] font-bold text-text-main flex items-center gap-2 tracking-tight drop-shadow-sm">
          {getViewTitle()}
        </h1>
        
        {/* Global Save Indicator (Contextual) */}
        {!['settings', 'inspire'].includes(currentView) && (
          <>
            <div className="w-[1px] h-4 bg-border/80" />
            <button 
              onClick={handleSave}
              disabled={saved || isSaving}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all duration-300
                ${saved 
                  ? 'text-text-muted bg-transparent cursor-default' 
                  : isSaving 
                    ? 'text-platform bg-platform/5' 
                    : 'text-text-secondary hover:text-text-main hover:bg-bg-hover cursor-pointer border border-transparent hover:border-border/50'
                }`}
            >
              {isSaving ? (
                <>
                  <Loader2 size={12} className="animate-spin text-platform" />
                  <span>正在保存...</span>
                </>
              ) : saved ? (
                <>
                  <CheckCircle2 size={12} className="text-green-500" />
                  <span>已保存草稿</span>
                </>
              ) : (
                <>
                  <Save size={12} />
                  <span>未保存</span>
                </>
              )}
            </button>
          </>
        )}
      </div>
      
      <div className="flex items-center gap-4">
        {/* Contextual Model Indicator */}
        {activeCategory && (
          <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4 duration-500">
            <span className="text-[11px] font-medium text-text-muted hidden md:block">当前驱动引擎</span>
            <div className="shadow-xs rounded-full">
              <ModelBadge category={activeCategory} />
            </div>
          </div>
        )}
        
        <div className="flex items-center gap-2">
          {/* Theme Toggle Action */}
          {mounted && (
            <button 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="w-8 h-8 rounded-full bg-white dark:bg-sidebar-bg dark:border-sidebar-border border border-border flex items-center justify-center text-text-secondary cursor-pointer hover:bg-bg-hover hover:text-text-main shadow-xs transition-colors shrink-0"
              title="切换外观"
            >
              {theme === 'dark' ? <Moon size={14} /> : <Sun size={14} />}
            </button>
          )}

          {/* Generic Topbar Actions (e.g., Help, Notifications) */}
          <div className="w-8 h-8 rounded-full bg-white dark:bg-sidebar-bg dark:border-sidebar-border border border-border flex items-center justify-center text-text-secondary cursor-pointer hover:bg-bg-hover hover:text-text-main shadow-xs transition-colors shrink-0">
             <Sparkles size={16} className="text-platform animate-pulse" />
          </div>
        </div>
      </div>
    </header>
  )
}
