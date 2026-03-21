import React from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'action'
  size?: 'default' | 'sm' | 'action'
  isLoading?: boolean
  icon?: React.ReactNode
}

export function Button({
  className = '',
  variant = 'primary',
  size = 'default',
  isLoading,
  icon,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const baseClasses = 'inline-flex items-center justify-center font-medium transition-all duration-150 ease-in-out whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
  
  const variants = {
    primary: 'bg-primary text-white hover:bg-[#D91C38] hover:-translate-y-[1px] hover:shadow-[0_3px_10px_rgba(255,36,66,0.3)] active:translate-y-0',
    ghost: 'bg-transparent text-text-secondary border border-border hover:bg-primary-light hover:text-primary hover:border-[#FFD6DC]',
    action: 'bg-primary text-white w-full font-semibold hover:bg-[#D91C38] hover:-translate-y-[1px] hover:shadow-[0_4px_14px_rgba(255,36,66,0.3)] active:translate-y-0 flex gap-2'
  }
  
  const sizes = {
    default: 'rounded-[7px] py-[7px] px-4 text-xs',
    sm: 'rounded-md py-[3px] px-2.5 text-[11px]',
    action: 'rounded-[10px] p-[11px] text-[13px]'
  }

  const selectedVariant = variants[variant]
  const selectedSize = size === 'action' ? sizes.action : sizes[size]
  
  return (
    <button
      className={`${baseClasses} ${selectedVariant} ${selectedSize} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="w-4 h-4 border-[2px] border-[#FFD6DC] border-t-primary rounded-full animate-spin mr-2" />
      ) : icon ? (
        <span className="mr-1.5 flex items-center">{icon}</span>
      ) : null}
      {children}
    </button>
  )
}
