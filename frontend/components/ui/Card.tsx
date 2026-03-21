import React from 'react'

export function Card({ className = '', children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div 
      className={`bg-card md:bg-white border border-border rounded-[10px] overflow-hidden ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ className = '', children }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`py-[11px] px-[15px] border-b border-border-light flex items-center justify-between bg-[#FFFCFB] ${className}`}>
      {children}
    </div>
  )
}

export function CardTitle({ className = '', children }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={`text-[10.5px] font-semibold text-text-muted tracking-[0.06em] uppercase ${className}`}>
      {children}
    </h3>
  )
}

export function CardBody({ className = '', padding = 'default', children }: React.HTMLAttributes<HTMLDivElement> & { padding?: 'default' | 'sm' | 'none' }) {
  const paddingClass = {
    default: 'p-[15px]',
    sm: 'py-[12px] px-[15px]',
    none: 'p-0'
  }[padding]

  return (
    <div className={`${paddingClass} ${className}`}>
      {children}
    </div>
  )
}
