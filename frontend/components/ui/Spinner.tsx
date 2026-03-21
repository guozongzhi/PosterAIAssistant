import React from 'react'

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <div 
      className={`w-[26px] h-[26px] border-[2.5px] border-[#FFD6DC] border-t-primary rounded-full animate-spin ${className}`}
    />
  )
}

export function LoadingState({ className = '', text = '加载中...' }: { className?: string; text?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center p-[50px] gap-3 flex-1 ${className}`}>
      <Spinner />
      <div className="text-[12.5px] text-text-muted">{text}</div>
    </div>
  )
}

export function EmptyState({ 
  className = '', 
  icon = '📭', 
  title = '暂无数据', 
  subTitle = '' 
}: { 
  className?: string; 
  icon?: React.ReactNode; 
  title?: string; 
  subTitle?: string; 
}) {
  return (
    <div className={`flex flex-col items-center justify-center py-[60px] px-5 gap-2.5 flex-1 ${className}`}>
      <div className="text-[42px] mb-1">{icon}</div>
      <div className="text-[14px] font-medium text-[#AAA]">{title}</div>
      {subTitle && <div className="text-[12px] text-[#CCC] text-center">{subTitle}</div>}
    </div>
  )
}
