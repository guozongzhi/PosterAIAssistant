import React from 'react'

type ChipProps = {
  children: React.ReactNode
  active?: boolean
  onClick?: () => void
  onRemove?: () => void
  variant?: 'default' | 'pill' | 'tag' | 'len'
  className?: string
}

export function Chip({ children, active, onClick, onRemove, variant = 'default', className = '' }: ChipProps) {
  if (variant === 'pill') {
    return (
      <button
        onClick={onClick}
        className={`px-4 py-1.5 rounded-full text-[12.5px] font-bold transition-all duration-300 whitespace-nowrap active:scale-95
                   ${active 
                     ? 'bg-platform text-white shadow-md shadow-platform/20 translate-y-[-1px]' 
                     : 'bg-white text-text-secondary hover:bg-platform/5 hover:text-platform border border-border/80 hover:border-platform/30'} ${className}`}
      >
        {children}
      </button>
    )
  }

  if (variant === 'len') {
    return (
      <button
        onClick={onClick}
        className={`px-3 py-1.5 rounded-lg text-[13px] font-bold transition-all duration-300 border-2 active:scale-95
                   ${active 
                     ? 'border-platform bg-platform/10 text-platform shadow-sm' 
                     : 'border-border bg-white text-text-secondary hover:border-border-light hover:bg-bg-hover'} ${className}`}
      >
        {children}
      </button>
    )
  }

  return (
    <div 
      onClick={onRemove ? undefined : onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] transition-all duration-300 border backdrop-blur-sm
                 ${active 
                   ? 'bg-platform/10 border-platform/40 text-platform font-bold shadow-sm' 
                   : 'bg-white/80 border-border/60 text-text-secondary font-medium hover:border-platform/30 hover:bg-platform/5 hover:text-platform cursor-pointer'} ${className}`}
    >
      <div className="flex-1 truncate">{children}</div>
      {onRemove && (
        <div 
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="w-4 h-4 flex items-center justify-center rounded-full hover:bg-platform hover:text-white cursor-pointer transition-colors"
        >
          ×
        </div>
      )}
    </div>
  )
}
