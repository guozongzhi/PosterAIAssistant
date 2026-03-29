'use client'

import React, { useState, useEffect } from 'react'
import { 
  Home, FileText, Video, Image as ImageIcon, Headphones, FileCode2,
  Settings, User, Plus, Search, HelpCircle, ChevronRight, LogOut, Check,
  Bot
} from 'lucide-react'
import { useAppStore, PlatformId } from '@/stores/appStore'
import clsx from 'clsx'
import { ChevronLeft } from 'lucide-react'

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
  const { currentView, setCurrentView, currentPlatform, setCurrentPlatform, updateAccount } = useAppStore()
  const [showPlatforms, setShowPlatforms] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false) // 新增局部折叠状态
  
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
    <div className={clsx(
      "relative h-full z-50 transition-all duration-500 shrink-0 group",
      isCollapsed ? "w-[72px]" : "w-[72px] lg:w-[210px]"
    )}>
      {/* 全时悬浮控制手柄（突破 aside hide） */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3.5 top-1/2 -translate-y-1/2 z-[60] w-3.5 h-12 bg-white/95 border border-border/80 border-l-0 rounded-r-md flex items-center justify-center shadow-md text-sidebar-text-muted hover:text-platform transition-all opacity-100 hover:w-4 hover:-right-4 cursor-pointer hidden lg:flex"
      >
        {isCollapsed ? <ChevronRight size={12} className="-ml-0.5" /> : <ChevronLeft size={12} className="-ml-0.5" />}
      </button>

      <aside className="w-full h-full bg-sidebar/60 backdrop-blur-3xl flex flex-col justify-between border-r border-sidebar-border relative overflow-hidden">
      
      {/* 顶部环境光晕效果 */}
      <div className="absolute top-[-100px] left-[-50px] w-[200px] h-[200px] bg-sidebar-glow rounded-full blur-[60px] pointer-events-none transition-all duration-700" />
      <div className="absolute bottom-[20%] right-[-50px] w-[150px] h-[150px] bg-sidebar-glow rounded-full blur-[50px] pointer-events-none opacity-50 transition-all duration-700" />

      {/* Top Section */}
      <div className="flex flex-col flex-1 min-h-0 relative z-10">
        
        {/* Logo Area */}
        <div className={clsx("p-4 pb-3 flex", isCollapsed ? "flex-col items-center justify-center gap-3" : "items-center justify-between")}>
          <div className="flex items-center gap-2 overflow-hidden px-1">
            <div className="w-8 h-8 shrink-0 rounded-[10px] bg-gradient-to-br from-platform to-platform-hover flex items-center justify-center text-white shadow-sm transition-all duration-300">
              <Bot size={20} className="text-white" />
            </div>
            {!isCollapsed && (
              <div className="hidden lg:flex flex-col">
                <span className="text-[14px] font-bold text-sidebar-text-active tracking-wide whitespace-nowrap">Poster AI</span>
                <span className="text-[10px] text-sidebar-text-muted font-medium whitespace-nowrap">智能创作引擎 3.0</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-0.5">
            <button onClick={() => setIsCollapsed(!isCollapsed)} className={clsx("p-1.5 rounded-md text-sidebar-text-muted hover:text-sidebar-text-active hover:bg-sidebar-bg-hover transition-colors shrink-0", isCollapsed ? "block" : "hidden lg:block")}>
              {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          </div>
        </div>

        {/* Platform Selector */}
        <div className={clsx("mb-5 relative w-full", isCollapsed ? "px-2" : "px-4")}>
          <div 
            onClick={() => setShowPlatforms(!showPlatforms)}
            className={clsx(
              "flex items-center rounded-[12px] bg-sidebar-bg-hover border border-sidebar-border cursor-pointer hover:bg-sidebar-bg-active transition-all group backdrop-blur-md",
              isCollapsed ? "justify-center p-2 mx-auto w-9 h-9" : "w-full justify-between p-2"
            )}
            title={isCollapsed ? `${PLATFORMS.find(p => p.id === currentPlatform)?.name}生花 (点击切换环境)` : undefined}
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              <span className="text-[18px] w-[22px] flex justify-center shrink-0">
                {PLATFORMS.find(p => p.id === currentPlatform)?.icon}
              </span>
              {!isCollapsed && (
                <div className="hidden lg:flex flex-col">
                  <span className="text-[12px] font-bold text-sidebar-text-active leading-tight whitespace-nowrap">
                    {PLATFORMS.find(p => p.id === currentPlatform)?.name}生花
                  </span>
                  <span className="text-[10px] text-sidebar-text-muted whitespace-nowrap">当前创作生态</span>
                </div>
              )}
            </div>
            {!isCollapsed && (
              <ChevronRight size={14} className={clsx("text-sidebar-text-muted transition-transform duration-300 hidden lg:block shrink-0", showPlatforms && "rotate-90")} />
            )}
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
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <span className="text-[16px] w-[22px] flex justify-center shrink-0">{p.icon}</span>
                    <span className={clsx("text-[12px] font-medium", isCollapsed ? "hidden" : "hidden lg:block", currentPlatform === p.id ? "text-sidebar-text-active font-bold" : "text-sidebar-text")}>{p.name}生花</span>
                  </div>
                  {!isCollapsed && currentPlatform === p.id && <Check size={14} className="text-platform hidden lg:block shrink-0" />}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto sidebar-scrollbar px-3 pb-4">
          
          <div className="mb-3">
            <div className={clsx("px-2 mb-1.5 items-center gap-2", isCollapsed ? "hidden" : "hidden lg:flex")}>
              <span className="text-[10px] font-bold tracking-[0.1em] text-sidebar-text-muted uppercase">发现 (Discover)</span>
              <div className="h-[1px] flex-1 bg-gradient-to-r from-sidebar-border to-transparent" />
            </div>
            <div className="flex flex-col gap-1">
              {discoverItems.map(item => (
                <NavItem key={item.id} active={currentView === item.id} icon={item.icon} label={item.label} onClick={() => setCurrentView(item.id)} isCollapsed={isCollapsed} />
              ))}
            </div>
          </div>

          <div className="mb-3">
            <div className={clsx("px-2 mb-1.5 items-center gap-2", isCollapsed ? "hidden" : "hidden lg:flex")}>
              <span className="text-[10px] font-bold tracking-[0.1em] text-sidebar-text-muted uppercase">创作 (Create)</span>
              <div className="h-[1px] flex-1 bg-gradient-to-r from-sidebar-border to-transparent" />
            </div>
            <div className="flex flex-col gap-1">
              {createItems.map(item => (
                <NavItem key={item.id} active={currentView === item.id} icon={item.icon} label={item.label} onClick={() => setCurrentView(item.id)} isCollapsed={isCollapsed} />
              ))}
            </div>
          </div>

          <div className="mb-3">
            <div className={clsx("px-2 mb-1.5 items-center gap-2", isCollapsed ? "hidden" : "hidden lg:flex")}>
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
                  isCollapsed={isCollapsed}
                />
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* Bottom Section */}
      <div className="p-4 pt-0 pb-6 relative z-10 flex flex-col gap-1.5 shrink-0">

        <NavItem 
          active={currentView === 'settings'} 
          icon={<Settings size={18} />} 
          label="引擎配置"
          onClick={() => setCurrentView('settings')}
          isCollapsed={isCollapsed}
        />
        
        {/* Account Info (Sync with AppStore) */}
        <div className="mx-2 mt-1 pt-2 border-t border-sidebar-border/50">
          {!mounted ? (
            <div className="h-10 bg-sidebar-bg-hover animate-pulse rounded-[12px]" />
          ) : (
            <div 
              onClick={async () => {
                if (!isConnected) {
                  setCurrentView('settings');
                } else {
                  if (!confirm('确定要退出当前小红书账号吗？')) return;
                  try {
                    const { MCPService } = await import('@/services/api');
                    MCPService.logout().catch(err => console.error('Logout API Error:', err));
                    updateAccount('xiaohongshu', null);
                  } catch (err) {
                    console.error('Logout error:', err);
                  }
                }
              }}
              className={clsx(
                "flex items-center rounded-[12px] transition-all cursor-pointer group",
                isCollapsed ? "justify-center p-2 mx-auto w-9 h-9" : "w-[calc(100%-4px)] gap-3 px-3 py-2.5 mx-0.5",
                isConnected 
                  ? "hover:bg-red-500/10 text-sidebar-text-active" 
                  : "bg-platform/5 hover:bg-platform/10 text-sidebar-text-active"
              )}
              title={isCollapsed ? (isConnected ? '当前已登录 (点击退出)' : '当前未登录 (点击连接)') : undefined}
            >
              {isConnected ? (
                <LogOut size={16} className={clsx("shrink-0 transition-colors", isCollapsed ? "w-5 h-5 group-hover:text-red-500" : "text-sidebar-text-muted group-hover:text-red-500")} />
              ) : (
                <User size={16} className={clsx("shrink-0 transition-colors", isCollapsed ? "w-5 h-5 text-platform" : "text-platform")} />
              )}
              
              {!isCollapsed && (
                <div className="flex flex-col overflow-hidden">
                  <span className="text-[12px] font-semibold truncate leading-tight">
                    {isConnected ? '已登录' : '未登录'}
                  </span>
                  <span className={clsx(
                    "text-[9px] mt-0.5 whitespace-nowrap transition-colors",
                    isConnected ? "text-sidebar-text-muted group-hover:text-red-400" : "text-platform/80 group-hover:text-platform"
                  )}>
                    {isConnected ? '点击退出当前账号' : '点击前往连接环境'}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      </aside>
    </div>
  )
}

function NavItem({ active, icon, label, onClick, isCollapsed }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void, isCollapsed?: boolean }) {
  return (
    <div 
      onClick={onClick}
      className={clsx(
        "relative flex items-center rounded-[10px] cursor-pointer transition-all duration-300 group overflow-hidden",
        isCollapsed ? "justify-center p-2 mx-auto w-9 h-9" : "gap-3.5 px-3 py-2 mx-2 w-[calc(100%-16px)]",
        active ? "bg-sidebar-bg-active" : "hover:bg-sidebar-bg-hover"
      )}
      title={isCollapsed ? label : undefined}
    >
      {/* Active Indicator Line */}
      {active && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[60%] bg-platform rounded-r-full opacity-90" />
      )}
      
      <div className={clsx(
        "relative z-10 flex items-center justify-center transition-colors duration-300",
        active ? "text-platform" : "text-sidebar-text group-hover:text-sidebar-text-active"
      )}>
        {icon}
      </div>
      
      {!isCollapsed && (
        <span className={clsx(
          "relative z-10 text-[14px] transition-all duration-300 whitespace-nowrap",
          active ? "font-bold text-sidebar-text-active" : "font-medium text-sidebar-text group-hover:text-sidebar-text-active"
        )}>
          {label}
        </span>
      )}
    </div>
  )
}


