import React from 'react'

export function Card({ children, className = '' }: { children: React.ReactNode, className?: string }) {
  return (
    <div className={`bg-white rounded-2xl border border-border/60 shadow-card hover:shadow-elevated transition-all duration-300 overflow-hidden flex flex-col relative group ${className}`}>
      {/* 极弱的渐变光泽底图 */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      <div className="relative z-10 flex flex-col h-full">
        {children}
      </div>
    </div>
  )
}

export function CardHeader({ children, className = '' }: { children: React.ReactNode, className?: string }) {
  return (
    <div className={`px-5 py-4 border-b border-border/40 bg-gradient-to-r from-bg-main/50 to-transparent ${className}`}>
      {children}
    </div>
  )
}

export function CardTitle({ children, className = '' }: { children: React.ReactNode, className?: string }) {
  return (
    <h3 className={`text-[14px] font-bold text-text-main tracking-wide ${className}`}>
      {children}
    </h3>
  )
}

export function CardBody({ children, className = '', padding = 'default' }: { children: React.ReactNode, className?: string, padding?: 'default' | 'none' | 'sm' }) {
  const paddingClasses = {
    default: 'p-5',
    sm: 'p-3',
    none: 'p-0',
  }
  return (
    <div className={`${paddingClasses[padding]} flex-1 ${className}`}>
      {children}
    </div>
  )
}
