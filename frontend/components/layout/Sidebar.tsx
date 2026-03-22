'use client'

import React, { useState, useEffect } from 'react'
import { 
  Home, FileText, Video, Image as ImageIcon, Headphones, FileCode2,
  Settings, User, Plus, Search, HelpCircle, ChevronRight, LogOut, Check,
  Bot
} from 'lucide-react'
import { useAppStore, PlatformId } from '@/stores/appStore'
import clsx from 'clsx'

const PLATFORMS: { id: PlatformId; name: string; icon: string }[] = [
  { id: 'xiaohongshu', name: '小红书', icon: '📕' },
  { id: 'douyin', name: '抖音', icon: '🎵' },
  { id: 'zhihu', name: '知乎', icon: '知' },
  { id: 'weibo', name: '微博', icon: '👀' },
]

const NAV_ITEMS: { id: string; label: string; icon: React.ReactNode; group: 'discover' | 'create' | 'analyze' }[] = [
  { id: 'inspire', label: '灵感发现', icon: <Search size={18} />, group: 'discover' },
  { id: 'generate', label: '图文创作', icon: <FileText size={18} />, group: 'create' },
  { id: 'blog', label: '长文生成', icon: <FileCode2 size={18} />, group: 'create' },
  { id: 'podcast', label: '播客脚本', icon: <Headphones size={18} />, group: 'create' },
  { id: 'video_script', label: '视频脚本', icon: <Video size={18} />, group: 'create' },
  { id: 'image_ai', label: '图片生成', icon: <ImageIcon size={18} />, group: 'create' },
  { id: 'digital_human', label: '数字人视频', icon: <User size={18} />, group: 'create' },
  { id: 'replicate', label: '爆款对标', icon: <Plus size={18} />, group: 'analyze' },
  { id: 'video_to_notes', label: '视频转笔记', icon: <FileText size={18} />, group: 'analyze' },
  { id: 'book_breakdown', label: '拆书稿', icon: <FileCode2 size={18} />, group: 'analyze' },
]

export function Sidebar() {
  const { currentView, setCurrentView, currentPlatform, setCurrentPlatform } = useAppStore()
  const [showPlatforms, setShowPlatforms] = useState(false)
  const [mounted, setMounted] = useState(false)
  
  useEffect(() => {
    setMounted(true)
  }, [])

  // 按照 group 分组
  const discoverItems = NAV_ITEMS.filter(item => item.group === 'discover')
  const createItems = NAV_ITEMS.filter(item => item.group === 'create')
  const analyzeItems = NAV_ITEMS.filter(item => item.group === 'analyze')

  const xhsAccount = mounted ? useAppStore.getState().accounts[currentPlatform] : null
  const isConnected = xhsAccount?.isConnected

  return (
    <aside className="w-[72px] lg:w-[210px] shrink-0 h-full bg-sidebar flex flex-col justify-between border-r border-sidebar-border relative overflow-hidden transition-all duration-300">
      
      {/* 顶部环境光晕效果 */}
      <div className="absolute top-[-100px] left-[-50px] w-[200px] h-[200px] bg-sidebar-glow rounded-full blur-[60px] pointer-events-none transition-all duration-700" />
      <div className="absolute bottom-[20%] right-[-50px] w-[150px] h-[150px] bg-sidebar-glow rounded-full blur-[50px] pointer-events-none opacity-50 transition-all duration-700" />

      {/* Top Section */}
      <div className="flex flex-col flex-1 min-h-0 relative z-10">
        
        {/* Logo Area */}
        <div className="p-4 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-platform to-platform-hover flex items-center justify-center text-white shadow-glow transition-all duration-300">
              <Bot size={20} className="text-white" />
            </div>
            <div className="hidden lg:flex flex-col">
              <span className="text-[14px] font-bold text-sidebar-text-active tracking-wide">Poster AI</span>
              <span className="text-[10px] text-sidebar-text-muted font-medium">智能创作引擎 3.0</span>
            </div>
          </div>
        </div>

        {/* Platform Selector */}
        <div className="px-4 mb-5 relative">
          <div 
            onClick={() => setShowPlatforms(!showPlatforms)}
            className="w-full flex items-center justify-between p-2.5 rounded-xl bg-sidebar-bg-hover border border-sidebar-border cursor-pointer hover:bg-sidebar-bg-active transition-all group backdrop-blur-md"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-[18px] w-[22px] flex justify-center">
                {PLATFORMS.find(p => p.id === currentPlatform)?.icon}
              </span>
              <div className="hidden lg:flex flex-col">
                <span className="text-[12px] font-bold text-sidebar-text-active leading-tight">
                  {PLATFORMS.find(p => p.id === currentPlatform)?.name}生花
                </span>
                <span className="text-[10px] text-sidebar-text-muted">当前创作生态</span>
              </div>
            </div>
            <ChevronRight size={14} className={clsx("text-sidebar-text-muted transition-transform duration-300 hidden lg:block", showPlatforms && "rotate-90")} />
          </div>

          {/* Platform Dropdown */}
          {showPlatforms && (
            <div className="absolute top-[calc(100%+8px)] left-4 right-4 bg-white/95 backdrop-blur-xl border border-border rounded-xl p-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.08)] z-50 animate-in fade-in slide-in-from-top-2">
              {PLATFORMS.map(p => (
                <div 
                  key={p.id}
                  onClick={() => {
                    setCurrentPlatform(p.id)
                    setShowPlatforms(false)
                  }}
                  className={clsx(
                    "flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition-all",
                    currentPlatform === p.id ? "bg-platform/10" : "hover:bg-bg-hover"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-[16px] w-[22px] flex justify-center">{p.icon}</span>
                    <span className={clsx("text-[12px] font-medium hidden lg:block", currentPlatform === p.id ? "text-sidebar-text-active font-bold" : "text-sidebar-text")}>{p.name}生花</span>
                  </div>
                  {currentPlatform === p.id && <Check size={14} className="text-platform hidden lg:block" />}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto sidebar-scrollbar px-3 pb-4">
          
          <div className="mb-5">
            <div className="px-2 mb-2 hidden lg:flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-[0.1em] text-sidebar-text-muted uppercase">发现 (Discover)</span>
              <div className="h-[1px] flex-1 bg-gradient-to-r from-sidebar-border to-transparent" />
            </div>
            <div className="flex flex-col gap-0.5">
              {discoverItems.map(item => (
                <NavItem key={item.id} active={currentView === item.id} icon={item.icon} label={item.label} onClick={() => setCurrentView(item.id)} />
              ))}
            </div>
          </div>

          <div className="mb-5">
            <div className="px-2 mb-2 hidden lg:flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-[0.1em] text-sidebar-text-muted uppercase">创作 (Create)</span>
              <div className="h-[1px] flex-1 bg-gradient-to-r from-sidebar-border to-transparent" />
            </div>
            <div className="flex flex-col gap-0.5">
              {createItems.map(item => (
                <NavItem key={item.id} active={currentView === item.id} icon={item.icon} label={item.label} onClick={() => setCurrentView(item.id)} />
              ))}
            </div>
          </div>

          <div className="mb-5">
            <div className="px-2 mb-2 hidden lg:flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-[0.1em] text-sidebar-text-muted uppercase">分析 (Analyze)</span>
               <div className="h-[1px] flex-1 bg-gradient-to-r from-sidebar-border to-transparent" />
            </div>
            <div className="flex flex-col gap-1">
              {analyzeItems.map(item => (
                <NavItem 
                  key={item.id} 
                  active={currentView === item.id} 
                  icon={item.icon} 
                  label={item.label}
                  onClick={() => setCurrentView(item.id)}
                />
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* Bottom Section */}
      <div className="p-4 pt-0 relative z-10 flex flex-col gap-2">
        <NavItem 
          active={currentView === 'settings'} 
          icon={<Settings size={18} />} 
          label="引擎配置"
          onClick={() => setCurrentView('settings')}
        />
        
        {/* Account Info (Sync with AppStore) */}
        {!mounted ? (
          <div className="mt-2 h-[58px] bg-sidebar-bg-hover animate-pulse rounded-xl" />
        ) : (
          <div 
            onClick={() => {
              if (!isConnected) {
                setCurrentView('settings');
              }
            }}
            className={clsx(
              "mt-2 flex items-center justify-between px-3 py-2.5 rounded-xl backdrop-blur-md border border-sidebar-border transition-all cursor-pointer group",
              isConnected 
                ? "bg-sidebar-bg-hover/50 hover:bg-sidebar-bg-active" 
                : "bg-platform/5 hover:bg-platform/10 border-platform/20"
            )}
          >
            <div className="flex items-center gap-3">
              {xhsAccount?.avatar ? (
                <img 
                  src={xhsAccount.avatar} 
                  alt="Avatar" 
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-black/5"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-sm ring-2 ring-black/5">
                  {xhsAccount?.nickname?.charAt(0) || 'U'}
                </div>
              )}
              <div className="hidden lg:flex flex-col">
                 <span className="text-[13px] font-semibold text-sidebar-text-active truncate max-w-[100px]">
                   {xhsAccount?.nickname || '未建立信道'}
                 </span>
                 <span className="text-[10px] text-sidebar-text-muted">
                   {isConnected ? '已同步云端画像' : '点击前往建立连接'}
                 </span>
              </div>
            </div>
            {isConnected && (
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentView('settings');
                }}
                className="p-1 hover:bg-black/5 rounded-md transition-colors"
                title="退出并重置"
              >
                <LogOut size={16} className="text-sidebar-text-muted group-hover:text-sidebar-text-active" />
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}

function NavItem({ active, icon, label, onClick }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <div 
      onClick={onClick}
      className={clsx(
        "relative flex items-center gap-4 px-3.5 py-2.5 rounded-[12px] cursor-pointer transition-all duration-300 group overflow-hidden",
        active ? "bg-sidebar-bg-active" : "hover:bg-sidebar-bg-hover"
      )}
    >
      {/* Active Indicator Line */}
      {active && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[60%] bg-platform rounded-r-full shadow-[0_0_10px_var(--platform-accent)]" />
      )}
      
      <div className={clsx(
        "relative z-10 flex items-center justify-center transition-colors duration-300",
        active ? "text-platform" : "text-sidebar-text group-hover:text-sidebar-text-active"
      )}>
        {icon}
      </div>
      
      <span className={clsx(
        "relative z-10 text-[14px] hidden lg:block transition-all duration-300",
        active ? "font-bold text-sidebar-text-active" : "font-semibold text-sidebar-text group-hover:text-sidebar-text-active shadow-sm"
      )}>
        {label}
      </span>
      
      {/* Hover Background Glow */}
      {!active && (
        <div className="absolute inset-0 bg-gradient-to-r from-black/0 to-black/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      )}
    </div>
  )
}


