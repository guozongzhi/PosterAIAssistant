'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useAppStore, ModelCategory, MODEL_OPTIONS, ModelConfig } from '@/stores/appStore'
import { Check, ChevronDown } from 'lucide-react'
import clsx from 'clsx'

interface ModelBadgeProps {
  category: ModelCategory
}

export function ModelBadge({ category }: ModelBadgeProps) {
  const { modelConfigs, setModelConfig } = useAppStore()
  const config = modelConfigs[category]
  const options = MODEL_OPTIONS[category] || []
  const [isOpen, setIsOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  // 点击外部关闭 Popover
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if (!config) return null

  const handleSelect = (model: ModelConfig) => {
    setModelConfig(category, model)
    setIsOpen(false)
  }

  return (
    <div className="relative" ref={popoverRef}>
      {/* Trigger Button */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-white cursor-pointer transition-all duration-200 group shadow-sm z-10 relative",
          isOpen ? "border-primary bg-primary/5 shadow-md" : "border-border hover:border-primary hover:bg-primary/5 hover:shadow-md"
        )}
      >
        <span className="text-[14px]">{config.icon}</span>
        <span className="text-[11px] font-semibold text-text-secondary group-hover:text-primary transition-colors">
          {config.name}
        </span>
        <div className="w-1 h-1 rounded-full bg-green-500 animate-pulse ml-0.5" />
        <ChevronDown className={clsx("w-3 h-3 text-text-muted transition-transform duration-200", isOpen && "rotate-180")} />
      </div>

      {/* Popover Content */}
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-border/50 py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="px-3 py-2 border-b border-border/50 mb-1">
            <h4 className="text-[12px] font-bold text-text-main">切换模型</h4>
            <p className="text-[10px] text-text-muted">选择用于此功能的 AI 模型</p>
          </div>
          <div className="max-h-60 overflow-y-auto custom-scrollbar p-1">
            {options.map((model) => {
              const isActive = model.id === config.id
              return (
                <button
                  key={model.id}
                  onClick={() => handleSelect(model)}
                  className={clsx(
                    "w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors",
                    isActive ? "bg-primary/5" : "hover:bg-bg-hover"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[16px]">{model.icon}</span>
                    <div className="flex flex-col">
                      <span className={clsx("text-[12px] font-medium leading-tight", isActive ? "text-primary" : "text-text-main")}>
                        {model.name}
                      </span>
                      <span className="text-[10px] text-text-muted capitalize">
                        {model.provider}
                      </span>
                    </div>
                  </div>
                  {isActive && <Check className="w-4 h-4 text-primary" />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
