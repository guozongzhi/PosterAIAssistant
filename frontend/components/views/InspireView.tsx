'use client'

import React, { useState, useEffect } from 'react'
import { MCPService } from '@/services/api'
import clsx from 'clsx'
import { MCPFeedItem } from '@/types/api'
import { Chip } from '@/components/ui/Chip'
import { LoadingState, EmptyState } from '@/components/ui/Spinner'
import { RotateCw, User, Copy } from 'lucide-react'

import { useAppStore } from '@/stores/appStore'
import { CategoryManageModal } from '@/components/modals/CategoryManageModal'
import { Settings2 } from 'lucide-react'

// CATEGORIES constant removed, now managed via appStore.activeCategories
const COLOR_CLASSES = [
  'after:bg-platform',
  'after:bg-[#FF6B47]',
  'after:bg-[#A855F7]',
  'after:bg-[#3B82F6]',
  'after:bg-[#10B981]',
  'after:bg-[#F59E0B]'
]

export function InspireView() {
  const { currentPlatform, accounts, setCurrentView, setSelectedInspireItem, activeCategories } = useAppStore()
  const user = accounts[currentPlatform]
  const [activeCategory, setActiveCategory] = useState("全部")
  const [items, setItems] = useState<MCPFeedItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isManageModalOpen, setIsManageModalOpen] = useState(false)
  
  // 监听分类列表变化，如果当前分类被移除，回退到 "全部"
  useEffect(() => {
    if (!activeCategories.includes(activeCategory)) {
        setActiveCategory("全部")
    }
  }, [activeCategories])

  // 监听分类切换或登录状态变化，自动重载列表
  useEffect(() => {
    fetchFeed(activeCategory)
  }, [activeCategory, user?.isConnected, currentPlatform])

  const fetchFeed = async (category: string) => {
    try {
      setIsLoading(true)
      const res = await MCPService.getInspireFeed(category)
      if (res.code === 200 && res.data) {
        setItems(res.data)
      } else {
        setItems([])
      }
    } catch (err) {
      console.error('Failed to fetch inspire feed', err)
      setItems([])
    } finally {
      setIsLoading(false)
    }
  }

  const handleUseItem = (item: MCPFeedItem, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setSelectedInspireItem(item)
    setCurrentView('replicate')
  }

  const formatLikes = (likes: number) => {
    if (likes >= 10000) {
      return (likes / 10000).toFixed(1) + 'w'
    }
    return likes.toString()
  }

  return (
    <div className="flex flex-col  h-full overflow-hidden">
      {/* Body Content Area - Top Header removed as per user request to avoid redundancy with Topbar */}
      <div className="overflow-y-auto p-5 flex flex-col gap-5 flex-1 custom-scrollbar">
        {/* Filters and Actions - 粘性定位 */}
        <div className="sticky top-0 z-10 backdrop-blur-md bg-bg-main/80 -mx-5 px-5 py-3 mb-2 border-b border-border/30">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 flex-wrap flex-1">
              {activeCategories.map(cat => (
                <Chip
                  key={cat}
                  variant="pill"
                  active={activeCategory === cat}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </Chip>
              ))}
              {/* Manage Categories Button */}
              <button
                  onClick={() => setIsManageModalOpen(true)}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-bg-secondary text-text-muted hover:bg-platform/10 hover:text-platform transition-all border border-border/50 group/manage"
                  title="管理我的频道"
              >
                  <Settings2 className="w-4 h-4 group-hover/manage:rotate-90 transition-transform duration-500" />
              </button>
            </div>
            <button
              onClick={() => fetchFeed(activeCategory)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-caption font-medium text-text-secondary hover:bg-bg-secondary hover:text-platform transition-all border border-transparent hover:border-border-light active:scale-95 flex-shrink-0"
            >
              <RotateCw className={clsx("w-3.5 h-3.5", isLoading && "animate-spin")} />
              刷新热榜
            </button>
          </div>
        </div>

        {/* Content Grid - 响应式布局 */}
        {isLoading ? (
          <LoadingState text="正在搜索全网热门灵感..." className="glass-panel rounded-2xl p-12" />
        ) : items.length === 0 ? (
          <EmptyState title="暂无相关热门灵感" subTitle="请尝试切换其他分类或稍后再试" className="glass-panel rounded-2xl p-12" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-4">
            {items.map((item, index) => {
              const bgClass = COLOR_CLASSES[index % COLOR_CLASSES.length]
              const heatLevel = Math.max(1, Math.min(5, Math.ceil((item.likes || 0) / 10000)))

              return (
                <div
                  key={item.feed_id}
                  className={`flex flex-col glow-card rounded-[18px] group hover:shadow-xl hover:-translate-y-1 transition-all duration-300`}
                >
                  <div className={`absolute top-0 right-0 w-16 h-16 rounded-bl-[64px] opacity-[0.06] z-0 transition-opacity group-hover:opacity-[0.15] ${bgClass}`}></div>

                  {/* 跳转原文按钮 */}
                  <a
                    href={item.feed_id ? `https://www.xiaohongshu.com/explore/${item.feed_id}?xsec_token=${item.xsec_token}&xsec_source=pc_feed` : '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute top-2.5 right-2.5 z-20 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-full p-1.5 transition-colors cursor-pointer group/link"
                    title="在小红书查看原文"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                  </a>

                  {/* 封面图区域 */}
                  {item.cover_url && (
                    <div className="w-full aspect-[3/4] relative overflow-hidden bg-gray-50 flex-shrink-0 group/img">
                      <img
                        src={item.cover_url}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />

                      {/* Overlay: TOP Label */}
                      <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-white text-xs font-bold px-2 py-0.5 rounded-[6px] shadow-sm tracking-wide z-10 transition-transform group-hover:scale-105">
                        TOP {index + 1}
                      </div>

                      {/* Overlay: Action Buttons (Embedded inside preview as links) */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-4 gap-3">
                        <button
                          onClick={(e) => handleUseItem(item, e)}
                          className="w-full glass-panel !bg-background/40 hover:!bg-platform/90 text-platform hover:text-white rounded-[12px] py-2.5 text-[13px] font-bold shadow-glow flex items-center justify-center gap-2 transform translate-y-4 group-hover:translate-y-0"
                        >
                          <Copy className="w-4 h-4" />
                          复刻爆款笔记
                        </button>
                      </div>

                      {item.note_type === 'video' && (
                        <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-md rounded-full p-2 shadow-sm z-10">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 详情区 */}
                  <div className="p-4 flex flex-col flex-1 z-10">
                    <div className="text-h3 mb-3 line-clamp-2 text-text-main group-hover:text-platform transition-colors min-h-[42px]">
                      {item.title || '无标题热门笔记'}
                    </div>

                    {/* 内容摘要预览 - hover时显示 */}
                    {item.content && (
                      <div className="text-caption text-text-secondary line-clamp-2 mb-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        {item.content}
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-auto">
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        {item.author_avatar ? (
                          <div className="relative w-6 h-6 flex-shrink-0">
                            <img src={item.author_avatar} referrerPolicy="no-referrer" className="w-full h-full rounded-full object-cover ring-2 ring-background border border-border/50" alt="author" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-bg-secondary border border-border flex-shrink-0 flex items-center justify-center">
                            <User className="w-3 h-3 text-text-muted" />
                          </div>
                        )}
                        <span className="text-caption font-medium text-text-secondary truncate group-hover:text-text-main transition-colors">{item.author_name}</span>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs font-bold text-platform flex items-center gap-1">
                          <span className="opacity-70">❤️</span>
                          {formatLikes(item.likes)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <CategoryManageModal 
        isOpen={isManageModalOpen} 
        onClose={() => setIsManageModalOpen(false)} 
      />
    </div>
  )
}

function Button({ children, variant, size, className, ...props }: any) {
    const base = "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
    const variants: any = {
      primary: "bg-platform text-white hover:bg-platform/90",
      ghost: "hover:bg-secondary text-text-secondary hover:text-text-main",
    }
    const sizes: any = {
      sm: "h-8 px-3 text-xs",
      default: "h-10 px-4 py-2"
    }
    return (
      <button className={`${base} ${variants[variant] || ""} ${sizes[size] || sizes.default} ${className}`} {...props}>
        {children}
      </button>
    )
  }
