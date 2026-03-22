import React from 'react'

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <div 
      className={`w-6 h-6 border-[2.5px] border-platform-light border-t-platform rounded-full animate-spin ${className}`}
    />
  )
}

export function LoadingState({ className = '', text = 'AI 正在思考中...' }: { className?: string; text?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center p-12 gap-4 flex-1 ${className}`}>
      <div className="relative">
        <Spinner className="w-8 h-8 relative z-10" />
        <div className="absolute inset-0 bg-platform/20 blur-xl rounded-full scale-150 animate-pulse" />
      </div>
      <div className="text-[13px] font-medium text-text-secondary animate-pulse">{text}</div>
    </div>
  )
}

export function EmptyState({ 
  className = '', 
  icon = '✨', 
  title = '等待灵感降临', 
  subTitle = '' 
}: { 
  className?: string; 
  icon?: React.ReactNode; 
  title?: string; 
  subTitle?: string; 
}) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-6 gap-3 flex-1 ${className}`}>
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-platform/10 to-transparent flex items-center justify-center text-[32px] mb-2 shadow-sm animate-float">
        {icon}
      </div>
      <div className="text-[15px] font-bold text-text-main">{title}</div>
      {subTitle && <div className="text-[13px] text-text-muted text-center max-w-[280px] leading-relaxed">{subTitle}</div>}
    </div>
  )
}
