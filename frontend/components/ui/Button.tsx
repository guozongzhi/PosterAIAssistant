import React from 'react'
import { Loader2 } from 'lucide-react'
import clsx from 'clsx'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'action'
  size?: 'sm' | 'md' | 'lg' | 'icon'
  isLoading?: boolean
  icon?: React.ReactNode
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading = false, children, disabled, ...props }, ref) => {
    const baseStyles = "inline-flex items-center justify-center font-bold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]"
    
    // 使用平台变量重构色彩
    const variants = {
      primary: "bg-platform hover:bg-platform-hover text-white shadow-sm hover:shadow-md focus:ring-platform/50",
      action: "bg-gradient-to-r from-platform to-platform-hover text-white shadow-glow hover:shadow-[0_0_25px_var(--platform-accent)] hover:-translate-y-0.5 focus:ring-platform/50",
      secondary: "bg-bg-main text-text-main hover:bg-bg-hover hover:text-platform border border-border/50 focus:ring-bg-hover",
      outline: "border-[1.5px] border-border bg-transparent hover:bg-platform/5 hover:border-platform/30 text-text-main hover:text-platform focus:ring-platform/20",
      ghost: "bg-transparent hover:bg-platform/10 text-text-secondary hover:text-platform focus:ring-platform/20",
      danger: "bg-red-50 text-red-600 hover:bg-red-100 border border-red-100 focus:ring-red-500/50",
    }

    const sizes = {
      sm: "h-8 px-3 text-[12px] rounded-lg",
      md: "h-10 px-5 text-[13px] rounded-xl",
      lg: "h-12 px-8 text-[15px] rounded-2xl",
      icon: "h-9 w-9 rounded-xl",
    }

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={clsx(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {!isLoading && props.icon && <span className="mr-2">{props.icon}</span>}
        {children}
      </button>
    )
  }
)
Button.displayName = 'Button'
