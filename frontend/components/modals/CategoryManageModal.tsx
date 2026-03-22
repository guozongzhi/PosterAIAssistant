'use client'

import React from 'react'
import { X, Check } from 'lucide-react'
import { useAppStore } from '@/stores/appStore'
import clsx from 'clsx'

const ALL_CATEGORIES = ["全部", "推荐", "穿搭", "美食", "彩妆", "美妆", "影视", "职场", "情感", "家居", "游戏", "旅行", "健身", "数码", "科技", "萌宠"]

interface CategoryManageModalProps {
  isOpen: boolean
  onClose: () => void
}

export function CategoryManageModal({ isOpen, onClose }: CategoryManageModalProps) {
  const { activeCategories, updateActiveCategories } = useAppStore()

  if (!isOpen) return null

  const toggleCategory = (cat: string) => {
    if (cat === "全部") return // "全部" 不允许取消
    
    if (activeCategories.includes(cat)) {
      updateActiveCategories(activeCategories.filter(c => c !== cat))
    } else {
      // 保持顺序，或者简单 push
      updateActiveCategories([...activeCategories, cat])
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="relative bg-white w-full max-w-[480px] rounded-[24px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="px-6 py-5 border-b border-border-light flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h3 className="text-[17px] font-bold text-text-main">管理我的频道</h3>
            <p className="text-[12px] text-text-muted mt-0.5">点击添加或移除频道，自定义你的发现页</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-bg-hover rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-text-secondary" />
          </button>
        </div>
        
        <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
          <div className="grid grid-cols-3 gap-3">
            {ALL_CATEGORIES.map(cat => {
              const isActive = activeCategories.includes(cat)
              const isFixed = cat === "全部"
              
              return (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  disabled={isFixed}
                  className={clsx(
                    "relative flex items-center justify-center h-[42px] rounded-[12px] border text-[13px] font-medium transition-all group",
                    isActive 
                      ? "bg-platform-light border-platform/30 text-platform shadow-sm" 
                      : "bg-bg-main border-border text-text-secondary hover:border-platform/30 hover:bg-white hover:text-platform",
                    isFixed && "opacity-50 cursor-not-allowed grayscale"
                  )}
                >
                  {cat}
                  {isActive && !isFixed && (
                    <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-platform text-white rounded-full flex items-center justify-center shadow-sm">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
        
        <div className="px-6 py-4 bg-bg-main/50 border-t border-border-light flex justify-center">
          <button 
            onClick={onClose}
            className="w-full bg-platform text-white h-[44px] rounded-[14px] font-bold text-[14px] hover:bg-platform-hover transition-all active:scale-95 shadow-lg shadow-platform/20"
          >
            保存并返回
          </button>
        </div>
      </div>
    </div>
  )
}
