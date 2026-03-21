'use client'

import React from 'react'
import { useAppStore, ModelCategory } from '@/stores/appStore'

interface ModelBadgeProps {
  category: ModelCategory
}

export function ModelBadge({ category }: ModelBadgeProps) {
  const { modelConfigs, setCurrentView } = useAppStore()
  const config = modelConfigs[category]

  if (!config) return null

  return (
    <div 
      onClick={() => setCurrentView('settings')}
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-white hover:border-primary hover:bg-primary/5 cursor-pointer transition-all duration-200 group shadow-sm hover:shadow-md"
    >
      <span className="text-[14px]">{config.icon}</span>
      <span className="text-[11px] font-semibold text-text-secondary group-hover:text-primary transition-colors">
        {config.name}
      </span>
      <div className="w-1 h-1 rounded-full bg-green-500 animate-pulse ml-0.5" />
    </div>
  )
}
