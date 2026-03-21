import React from 'react'

interface ChipProps extends React.HTMLAttributes<HTMLDivElement> {
  active?: boolean
  emoji?: string
  variant?: 'default' | 'pill' | 'tag' | 'len'
}

export function Chip({ className = '', active, emoji, variant = 'default', children, ...props }: ChipProps) {
  
  if (variant === 'pill') {
    return (
      <div 
        className={`border rounded-full py-1 px-3 text-[11.5px] cursor-pointer transition-all duration-150 inline-flex items-center justify-center
          ${active 
            ? 'border-primary bg-primary-light text-primary font-medium' 
            : 'border-border bg-secondary text-text-secondary hover:border-[#FFD6DC] hover:text-primary'} ${className}`}
        {...props}
      >
        {children}
      </div>
    )
  }

  if (variant === 'tag') {
    return (
      <div 
        className={`bg-primary-light text-[#C41E35] text-[11px] rounded-md py-[3px] px-[9px] font-medium cursor-pointer transition-all duration-150 border border-transparent hover:bg-[#FFD6DC] hover:border-primary inline-flex items-center justify-center ${className}`}
        {...props}
      >
        {children}
      </div>
    )
  }

  if (variant === 'len') {
    return (
      <div 
        className={`flex-1 text-center border rounded-[7px] py-1.5 px-1 text-[11px] cursor-pointer transition-all duration-150
          ${active 
            ? 'border-primary bg-primary-light text-primary font-medium' 
            : 'border-border bg-secondary text-text-secondary hover:border-[#FFD6DC] hover:text-primary'} ${className}`}
        {...props}
      >
        {children}
      </div>
    )
  }

  // Default block chip (used in grids)
  return (
    <div 
      className={`border rounded-lg py-[7px] px-1.5 text-center cursor-pointer transition-all duration-150 text-[11.5px] flex flex-col items-center justify-center
        ${active 
          ? 'border-primary bg-primary-light text-primary font-medium' 
          : 'border-border bg-secondary text-text-secondary hover:border-[#FFD6DC] hover:bg-primary-light hover:text-primary'} ${className}`}
      {...props}
    >
      {emoji && <span className="text-[15px] block mb-[3px]">{emoji}</span>}
      {children}
    </div>
  )
}
