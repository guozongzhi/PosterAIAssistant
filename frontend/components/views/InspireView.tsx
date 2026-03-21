'use client'

import React, { useState, useEffect } from 'react'
import { MCPService } from '@/services/api'
import { MCPFeedItem } from '@/types/api'
import { Chip } from '@/components/ui/Chip'
import { LoadingState, EmptyState } from '@/components/ui/Spinner'

import { useAppStore } from '@/stores/appStore'
import { ModelBadge } from '@/components/ui/ModelBadge'

const CATEGORIES = ["全部", "穿搭", "美妆", "美食", "旅行", "数码", "影视", "职场", "萌宠"]
const COLOR_CLASSES = [
  'after:bg-[#FF2442]',
  'after:bg-[#FF6B47]',
  'after:bg-[#A855F7]',
  'after:bg-[#3B82F6]',
  'after:bg-[#10B981]',
  'after:bg-[#F59E0B]'
]

export function InspireView() {
  const { user, setCurrentView, setSelectedInspireItem } = useAppStore()
  const [activeCategory, setActiveCategory] = useState("全部")
  const [items, setItems] = useState<MCPFeedItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  
  // 监听分类切换或登录状态变化，自动重载列表
  useEffect(() => {
    fetchFeed(activeCategory)
  }, [activeCategory, user?.is_logged_in])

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
    <div className="flex flex-col bg-background h-full overflow-hidden">
      {/* Global Header synchronized with other views */}
      <div className="bg-white border-b border-border px-6 py-3 flex items-center justify-between shrink-0 animate-in fade-in duration-300">
        <div className="flex items-center gap-3">
          <h2 className="text-[15px] font-bold text-text-main">灵感发现</h2>
          <div className="h-4 w-[1px] bg-border mx-1" />
          <span className="text-[11px] text-text-muted flex items-center gap-1.5 select-none">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            全网热搜 · 实时同步
          </span>
        </div>
        <div className="flex items-center gap-4">
          <ModelBadge category="llm" />
          <div className="h-5 w-[1px] bg-border" />
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" className="!h-8 !px-3 text-[12px]" onClick={() => fetchFeed(activeCategory)}>🔄 刷新热榜</Button>
          </div>
        </div>
      </div>

      {/* Body Content Area */}
      <div className="overflow-y-auto p-5 flex flex-col gap-4 flex-1 custom-scrollbar">
        {/* Filters */}
        <div className="flex gap-2 flex-wrap mb-1">
          {CATEGORIES.map(cat => (
            <Chip 
              key={cat} 
              variant="pill" 
              active={activeCategory === cat}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </Chip>
          ))}
        </div>

        {/* Content Grid */}
        {isLoading ? (
          <LoadingState text="正在搜索全网热门灵感..." className="bg-white rounded-[10px] border border-border p-12" />
        ) : items.length === 0 ? (
          <EmptyState title="暂无相关热门灵感" subTitle="请尝试切换其他分类或稍后再试" className="bg-white rounded-[10px] border border-border p-12" />
        ) : (
          <div className="grid grid-cols-2 gap-3 pb-4">
            {items.map((item, index) => {
              const bgClass = COLOR_CLASSES[index % COLOR_CLASSES.length]
              const heatLevel = Math.max(1, Math.min(5, Math.ceil((item.likes || 0) / 10000)))
              
              return (
                <div 
                  key={item.feed_id}
                  className={`flex flex-col bg-white border border-border rounded-[10px] transition-all duration-300 relative overflow-hidden hover:border-[#FFD6DC] hover:-translate-y-1 hover:shadow-[0_8px_24px_rgba(255,36,66,0.12)] group`}
                >
                  <div className={`absolute top-0 right-0 w-16 h-16 rounded-bl-[64px] opacity-[0.06] z-0 transition-opacity group-hover:opacity-[0.12] ${bgClass}`}></div>
                  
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
                    <div className="w-full aspect-[4/3] relative overflow-hidden bg-gray-50 flex-shrink-0">
                      <img 
                        src={item.cover_url} 
                        alt={item.title} 
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                      />
                      <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-md text-white text-[11px] font-bold px-2 py-0.5 rounded-[6px] shadow-sm tracking-wide">
                        TOP {index + 1}
                      </div>
                      {item.note_type === 'video' && (
                        <div className="absolute top-2 right-2 bg-black/40 backdrop-blur-sm rounded-full p-1.5 shadow-sm">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 详情与操作区 */}
                  <div className="p-3.5 flex flex-col flex-1 z-10">
                    <div className="text-[13.5px] font-semibold mb-2 line-clamp-2 text-text-main group-hover:text-primary transition-colors leading-[1.45]">
                      {item.title || '无标题热门笔记'}
                    </div>
                    
                    <div className="flex items-center justify-between mt-auto mb-3">
                      <div className="flex items-center gap-1.5 flex-1 min-w-0 pr-2">
                        {item.author_avatar ? (
                          <img src={item.author_avatar} referrerPolicy="no-referrer" className="w-5 h-5 rounded-full object-cover border border-border" alt="author" />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-gray-200 border border-border flex-shrink-0" />
                        )}
                        <span className="text-[11px] text-text-muted line-clamp-1">{item.author_name}</span>
                      </div>
                      
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <div className="flex gap-[1px] items-center">
                          {[1, 2, 3, 4, 5].map(level => (
                            <div 
                              key={level} 
                              className={`w-1 h-2.5 rounded-[1px] ${level <= heatLevel ? 'bg-primary' : 'bg-[#FFD6DC]'}`} 
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-bold text-primary">{formatLikes(item.likes)} 赞</span>
                      </div>
                    </div>

                    <button 
                      onClick={(e) => handleUseItem(item, e)}
                      className="bg-primary-light text-primary border border-[#FFD6DC] rounded-[8px] py-[6px] px-2.5 text-[11.5px] font-medium transition-all duration-200 w-full hover:bg-primary hover:text-white hover:border-primary flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2l.5-.5a4.03 4.03 0 0 0 2.56-1.04l8.26-8.26a2.14 2.14 0 1 0-3-3L7.56 15a4.03 4.03 0 0 0-1.04 2.56l-.5.5Z"/><path d="m14 7 3 3"/></svg>
                      复制爆款框架
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function Button({ children, variant, size, className, ...props }: any) {
    const base = "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
    const variants: any = {
      primary: "bg-primary text-white hover:bg-primary/90",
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
