'use client'

import React, { useEffect, useState, useRef } from 'react'
import { useAppStore, PlatformId } from '@/stores/appStore'
import { MCPService, ConfigService } from '@/services/api'
import { UserAuthModal } from '../modals/UserAuthModal'
import {
  Compass,
  PenLine,
  Copy,
  Video,
  BookOpen,
  Image as ImageIcon,
  UserSquare,
  FileText,
  Mic,
  Film,
  Settings,
  LogOut,
  RotateCw,
  ChevronDown,
  Check,
} from 'lucide-react'
import clsx from 'clsx'

const PLATFORMS: { id: PlatformId; label: string; icon: string; color: string }[] = [
  { id: 'xiaohongshu', label: '小红书', icon: '🔴', color: '#FF2442' },
  { id: 'douyin', label: '抖音', icon: '🎵', color: '#000000' },
  { id: 'zhihu', label: '知乎', icon: '📘', color: '#0066FF' },
  { id: 'weibo', label: '微博', icon: '📱', color: '#E6162D' },
]

const navGroups = [
  {
    title: '内容创作',
    items: [
      { id: 'inspire', label: '灵感发现', icon: Compass },
      { id: 'generate', label: '内容生成', icon: PenLine },
      { id: 'replicate', label: '内容复刻', icon: Copy },
    ]
  },
  {
    title: '素材处理',
    items: [
      { id: 'v2n', label: '视频转笔记', icon: Video },
      { id: 'book', label: '书籍拆解', icon: BookOpen },
      { id: 'imgai', label: '图片 AI', icon: ImageIcon },
    ]
  },
  {
    title: '内容形式',
    items: [
      { id: 'blog', label: '博客生成', icon: FileText },
      { id: 'podcast', label: '播客生成', icon: Mic, tag: 'NEW' },
    ]
  },
  {
    title: '多媒体创作',
    items: [
      { id: 'video_script', label: '视频脚本', icon: Film, tag: 'NEW' },
      { id: 'dh', label: '数字人视频', icon: UserSquare },
    ]
  }
]

export default function Sidebar() {
  const { 
    currentView, 
    setCurrentView, 
    currentPlatform, 
    setCurrentPlatform, 
    accounts, 
    updateAccount,
    loadModelConfigsFromBackend
  } = useAppStore()
  
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [isPlatformSelectorOpen, setIsPlatformSelectorOpen] = useState(false)
  const fetchInProgress = useRef(false)

  const currentAccount = accounts[currentPlatform]

  // 初始化加载
  useEffect(() => {
    loadModelConfigsFromBackend()
  }, [loadModelConfigsFromBackend])

  // 仅针对小红书平台的特殊初始化逻辑（向后兼容旧逻辑）
  useEffect(() => {
    if (currentPlatform !== 'xiaohongshu') return
    
    let retryCount = 0
    const maxRetries = 2
    let timeoutId: NodeJS.Timeout

    const fetchXhsUser = async () => {
      if (fetchInProgress.current || accounts.xiaohongshu?.isConnected) return
      fetchInProgress.current = true
      updateAccount('xiaohongshu', { isSyncing: true })
      
      try {
        const res = await MCPService.getMyProfile()
        if (res.code === 200 && res.data) {
          updateAccount('xiaohongshu', {
            id: res.data.userBasicInfo?.redId || 'unknown',
            nickname: res.data.userBasicInfo?.nickname || '已登录用户',
            avatar: res.data.userBasicInfo?.images || '',
            isConnected: true,
            isSyncing: false,
            details: res.data
          })
        } else if (retryCount < maxRetries) {
          retryCount++
          timeoutId = setTimeout(fetchXhsUser, 3000)
        } else {
          updateAccount('xiaohongshu', { isSyncing: false })
        }
      } catch (err) {
        if (retryCount < maxRetries) {
          retryCount++
          timeoutId = setTimeout(fetchXhsUser, 3000)
        } else {
          updateAccount('xiaohongshu', { isSyncing: false })
        }
      } finally {
        fetchInProgress.current = false
      }
    }
    
    fetchXhsUser()
    return () => {
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [currentPlatform, updateAccount])

  const handleLogout = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (currentPlatform !== 'xiaohongshu') {
        alert('目前仅支持小红书账号管理，其他平台账号接入开发中')
        return
    }
    if (!confirm('确定要退出当前小红书账号吗？')) return
    
    try {
      const res = await MCPService.logout()
      if (res.code === 200) {
        updateAccount('xiaohongshu', null)
      } else {
        alert('退出失败: ' + res.message)
      }
    } catch (err) {
      alert('退出失败，请重试')
    }
  }

  const handleSync = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (currentPlatform !== 'xiaohongshu') return
    
    updateAccount('xiaohongshu', { isSyncing: true })
    try {
      const res = await MCPService.syncProfile()
      if (res.code === 200 && res.data) {
        updateAccount('xiaohongshu', {
            nickname: res.data.userBasicInfo?.nickname,
            avatar: res.data.userBasicInfo?.images,
            details: res.data
        })
      } else {
        alert('同步请求已发送，后端排队抓取中...')
      }
    } catch (err) {
      alert('账号连接目前受频控保护，但抓取引擎已激活。')
    } finally {
      updateAccount('xiaohongshu', { isSyncing: false })
    }
  }

  return (
    <aside className="w-[200px] bg-card border-r border-border h-full flex flex-col flex-shrink-0 z-10 custom-scrollbar overflow-y-auto pb-4">
      {/* Platform Selector & Logo */}
      <div className="h-[60px] flex items-center px-[16px] flex-shrink-0 sticky top-0 bg-card z-30 border-b border-border-light/50">
        <div className="relative w-full">
          <button 
            onClick={() => setIsPlatformSelectorOpen(!isPlatformSelectorOpen)}
            className="flex items-center w-full px-2 py-1.5 rounded-lg hover:bg-bg-hover transition-colors group"
          >
            <div className="w-[24px] h-[24px] bg-primary rounded-md flex items-center justify-center mr-2.5 flex-shrink-0 shadow-sm">
                <span className="text-white text-[14px]">PA</span>
            </div>
            <div className="flex flex-col items-start overflow-hidden">
                <span className="text-[14px] font-bold text-text-main line-clamp-1">Poster AI</span>
                <div className="flex items-center gap-1">
                    <span className="text-[10px] text-text-muted font-medium truncate">
                        {PLATFORMS.find(p => p.id === currentPlatform)?.label}
                    </span>
                    <ChevronDown className={clsx("w-2.5 h-2.5 text-text-muted transition-transform", isPlatformSelectorOpen && "rotate-180")} />
                </div>
            </div>
          </button>

          {/* Platform Dropdown */}
          {isPlatformSelectorOpen && (
            <div className="absolute top-[calc(100%+8px)] left-0 w-full bg-white border border-border rounded-xl shadow-xl py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                {PLATFORMS.map((platform) => (
                    <button
                        key={platform.id}
                        onClick={() => {
                            setCurrentPlatform(platform.id)
                            setIsPlatformSelectorOpen(false)
                        }}
                        className="flex items-center w-full px-3 py-2 hover:bg-bg-hover transition-colors"
                    >
                        <span className="text-[16px] mr-2.5 leading-none">{platform.icon}</span>
                        <span className={clsx("text-[13px] flex-1 text-left", currentPlatform === platform.id ? "font-bold text-text-main" : "text-text-secondary")}>
                            {platform.label}
                        </span>
                        {currentPlatform === platform.id && <Check className="w-3.5 h-3.5 text-platform" />}
                    </button>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 flex flex-col gap-[18px] px-[12px] mt-4">
        {navGroups.map((group, i) => (
          <div key={i} className="flex flex-col">
            <div className="px-[10px] text-[10px] font-bold text-text-muted mb-[6px] tracking-[0.5px] uppercase opacity-70">
              {group.title}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon
              const active = currentView === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  className={clsx(
                    "flex items-center w-full h-[36px] px-[10px] rounded-[10px] cursor-pointer text-left transition-all relative mb-[2px] group",
                    active ? "bg-platform-light text-platform font-semibold shadow-sm" : "text-text-secondary hover:bg-bg-hover font-medium"
                  )}
                >
                  <Icon className={clsx("w-[15px] h-[15px] mr-[10px] transition-transform", active ? "scale-110" : "group-hover:translate-x-0.5")} strokeWidth={active ? 2.5 : 2} />
                  <span className="text-[13px]">{item.label}</span>
                  {item.tag && (
                    <span className="absolute right-[8px] bg-platform-light text-platform text-[9px] px-[5px] py-[1.5px] rounded-[4px] font-bold border border-platform/10">
                      {item.tag}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      {/* Footer Actions & Account */}
      <div className="mt-auto px-[12px] flex flex-col gap-2 pt-4 border-t border-border-light/50">
        <button
          onClick={() => setCurrentView('settings')}
          className={clsx(
            "flex items-center w-full h-[36px] px-[10px] rounded-[10px] cursor-pointer text-left transition-colors",
            currentView === 'settings' ? "bg-bg-hover text-text-main font-semibold" : "text-text-secondary hover:bg-bg-hover font-medium"
          )}
        >
          <Settings className="w-[15px] h-[15px] mr-[10px]" strokeWidth={2} />
          <span className="text-[13px]">模型与系统设置</span>
        </button>

        <div 
          onClick={() => setIsLoginModalOpen(true)}
          className="p-3 bg-bg-main rounded-xl border border-border cursor-pointer hover:border-platform/30 transition-all group relative overflow-hidden"
        >
          {/* Accent Glow */}
          <div className="absolute top-0 right-0 w-8 h-8 bg-platform/5 rounded-full blur-xl -translate-y-1/2 translate-x-1/2" />
          
          <div className="flex items-center mb-2.5">
            {currentAccount?.isConnected ? (
              <img src={currentAccount.avatar} className="w-8 h-8 rounded-full mr-2.5 object-cover border border-border" alt="avatar" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-platform flex items-center justify-center text-white text-[12px] mr-2.5 shadow-sm">
                {currentAccount?.isSyncing ? '...' : PLATFORMS.find(p => p.id === currentPlatform)?.icon || '?'}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-bold text-text-main truncate group-hover:text-platform transition-colors flex items-center justify-between">
                <span>{currentAccount?.nickname || (currentAccount?.isSyncing ? '同步中...' : '未连接账号')}</span>
                {currentAccount?.isConnected && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                            onClick={(e) => { e.stopPropagation(); handleSync(e); }}
                            className="p-1 hover:bg-platform/10 rounded-md text-platform"
                        >
                            <RotateCw className={clsx("w-3 h-3", currentAccount.isSyncing && "animate-spin")} />
                        </button>
                        <button 
                            onClick={(e) => { e.stopPropagation(); handleLogout(e); }}
                            className="p-1 hover:bg-red-50 rounded-md text-red-500"
                        >
                            <LogOut className="w-3 h-3" />
                        </button>
                    </div>
                )}
              </div>
              <div className="text-[10px] text-text-muted mt-0.5 truncate uppercase tracking-wider font-semibold opacity-60">
                {currentAccount?.isConnected ? (currentAccount.id ? `@${currentAccount.id}` : '核心连通') : '点击登录同步'}
              </div>
            </div>
          </div>
          
          <div className="bg-border-light h-1 rounded-full overflow-hidden mb-1.5">
            <div className="bg-platform h-full rounded-full transition-all duration-500" style={{ width: currentAccount?.isConnected ? '100%' : '5%' }}></div>
          </div>
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-text-muted">平台配额</span>
            <span className="font-bold text-platform">活跃</span>
          </div>
        </div>
      </div>

      <UserAuthModal 
        isOpen={isLoginModalOpen} 
        onClose={() => setIsLoginModalOpen(false)} 
      />
    </aside>
  )
}
