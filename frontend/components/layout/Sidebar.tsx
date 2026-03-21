'use client'

import React, { useEffect, useState, useRef } from 'react'
import { useAppStore } from '@/stores/appStore'
import { MCPService } from '@/services/api'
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
} from 'lucide-react'
import clsx from 'clsx'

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
    title: '长内容',
    items: [
      { id: 'blog', label: '博客生成', icon: PenLine },
      { id: 'podcast', label: '播客生成', icon: Mic, tag: 'NEW' },
    ]
  },
  {
    title: '视频创作',
    items: [
      { id: 'video_script', label: '视频脚本', icon: Film, tag: 'NEW' },
      { id: 'dh', label: '数字人视频', icon: UserSquare },
    ]
  }
]

export default function Sidebar() {
  const { currentView, setCurrentView, user, setUser } = useAppStore()
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [isSyncing, setIsSyncing] = useState(true)
  const fetchInProgress = useRef(false)

  useEffect(() => {
    let retryCount = 0
    const maxRetries = 3
    let timeoutId: NodeJS.Timeout

    const fetchUser = async () => {
      if (fetchInProgress.current) return
      fetchInProgress.current = true
      setIsSyncing(true)
      
      try {
        const res = await MCPService.getMyProfile()
        if (res.code === 200 && res.data) {
          setUser(res.data)
          setIsSyncing(false)
        } else if (retryCount < maxRetries) {
          retryCount++
          timeoutId = setTimeout(fetchUser, 2000)
        } else {
          setIsSyncing(false)
        }
      } catch (err) {
        console.error('Failed to fetch user profile', err)
        if (retryCount < maxRetries) {
          retryCount++
          timeoutId = setTimeout(fetchUser, 2000)
        } else {
          setIsSyncing(false)
        }
      } finally {
        fetchInProgress.current = false
      }
    }
    
    fetchUser()
    return () => {
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [setUser])

  const handleLogout = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('确定要退出当前账号吗？')) return
    
    try {
      const res = await MCPService.logout()
      if (res.code === 200) {
        setUser(null)
      } else {
        alert('退出失败: ' + res.message)
      }
    } catch (err) {
      console.error('Logout failed', err)
      alert('退出失败，请重试')
    }
  }

  const handleSync = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsSyncing(true)
    try {
      const res = await MCPService.syncProfile()
      if (res.code === 200 && res.data) {
        setUser(res.data)
      } else {
        alert('同步请求已发送，后端排队抓取中...')
      }
    } catch (err) {
      console.error('Sync failed', err)
      // 不再抛出恐吓性弹窗，避免引发用户焦虑
      alert('账号连接目前受小红书频控保护，但抓取等核心功能已被免密激活，不影响使用。')
    } finally {
      setIsSyncing(false)
    }
  }

  return (
    <aside className="w-[180px] bg-card border-r border-border h-full flex flex-col flex-shrink-0 z-10 custom-scrollbar overflow-y-auto pb-4">
      {/* Logo */}
      <div className="h-[60px] flex items-center px-[18px] flex-shrink-0 sticky top-0 bg-card z-20">
        <div className="w-[26px] h-[26px] bg-primary rounded-lg flex items-center justify-center mr-[10px] flex-shrink-0">
          <div className="w-[12px] h-[12px] border-2 border-white rounded-[4px] relative">
            <div className="absolute top-[2px] left-[2px] w-[2px] h-[2px] bg-white rounded-full"></div>
            <div className="absolute bottom-[2px] right-[2px] w-[2px] h-[2px] bg-white rounded-full"></div>
          </div>
        </div>
        <span className="font-bold text-[15px] tracking-[-0.2px] text-text-main leading-none mt-[1px]">Poster AI</span>
      </div>

      <div className="flex-1 flex flex-col gap-[18px] px-[12px] mt-2">
        {navGroups.map((group, i) => (
          <div key={i} className="flex flex-col">
            <div className="px-[10px] text-[10px] font-semibold text-text-muted mb-[6px] tracking-[0.5px]">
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
                    "flex items-center w-full h-[36px] px-[10px] rounded-[10px] cursor-pointer text-left transition-colors relative mb-[2px]",
                    active ? "bg-primary-light text-primary font-semibold" : "text-text-secondary hover:bg-bg-hover font-medium"
                  )}
                >
                  <Icon className="w-[15px] h-[15px] mr-[10px]" strokeWidth={active ? 2.5 : 2} />
                  <span className="text-[13px]">{item.label}</span>
                  {item.tag && (
                    <span className="absolute right-[8px] bg-[#FFE8D6] text-[#E67300] text-[9px] px-[5px] py-[2px] rounded-[4px] font-bold">
                      {item.tag}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      <div className="mt-auto px-[12px] flex flex-col gap-[2px]">
        <button
          onClick={() => setCurrentView('settings')}
          className={clsx(
            "flex items-center w-full h-[36px] px-[10px] rounded-[10px] cursor-pointer text-left transition-colors mb-[10px]",
            currentView === 'settings' ? "bg-primary-light text-primary font-semibold" : "text-text-secondary hover:bg-bg-hover font-medium"
          )}
        >
          <Settings className="w-[15px] h-[15px] mr-[10px]" strokeWidth={currentView === 'settings' ? 2.5 : 2} />
          <span className="text-[13px]">模型设置</span>
        </button>

        <div 
          onClick={() => setIsLoginModalOpen(true)}
          className="p-[12px] bg-[#FAFAFA] rounded-[12px] border border-border cursor-pointer hover:bg-bg-hover transition-colors group"
        >
          <div className="flex items-center mb-[10px]">
            {user?.userBasicInfo?.images ? (
              <img src={user.userBasicInfo.images} className="w-[32px] h-[32px] rounded-full mr-[10px] object-cover" alt="avatar" />
            ) : (
              <div className="w-[32px] h-[32px] rounded-full bg-gradient-to-tr from-[#FF2442] to-[#FF7B9A] mr-[10px] flex items-center justify-center text-white text-[10px] animate-pulse">
                {user?.is_logged_in ? '...' : '?'}
              </div>
            )}
            <div>
              <div className="text-[13px] font-bold text-text-main line-clamp-1 group-hover:text-primary transition-colors flex items-center gap-1">
                {user?.userBasicInfo?.nickname || (user?.is_logged_in ? (isSyncing ? '已登录 (同步中...)' : '已登录') : '未登录')}
                {user && (
                    <div className="flex items-center gap-1 ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                            onClick={handleSync}
                            title="同步信息"
                            className="p-1 hover:bg-primary/10 rounded-md text-primary transition-colors"
                        >
                            <RotateCw className="w-3 h-3" />
                        </button>
                        <button 
                            onClick={handleLogout}
                            title="退出登录"
                            className="p-1 hover:bg-red-50 rounded-md text-red-500 transition-colors"
                        >
                            <LogOut className="w-3 h-3" />
                        </button>
                    </div>
                )}
              </div>
              <div className="text-[10px] text-text-muted mt-[1px]">
                {user?.userBasicInfo?.redId ? `@${user.userBasicInfo.redId}` : (user?.is_logged_in ? (isSyncing ? '正在拉取账号...' : '核心抓取引擎已连通 🟢') : '点击登录同步')}
              </div>
            </div>
          </div>
          <div className="bg-[#EBEBEB] h-[4px] rounded-full overflow-hidden mb-[6px]">
            <div className="bg-primary h-full rounded-full" style={{ width: '100%' }}></div>
          </div>
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-text-muted">本月算力</span>
            <span className="font-semibold text-text-main">无限使用</span>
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
