import React, { forwardRef } from 'react'
import clsx from 'clsx'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={clsx(
          "w-full border border-border/60 rounded-xl py-2.5 px-3.5 font-sans text-[13px] text-text-main",
          "bg-white/60 backdrop-blur-sm outline-none transition-all duration-300",
          "placeholder:text-text-muted/60",
          "hover:border-platform/30 hover:bg-white/80",
          "focus:border-platform focus:bg-white focus:shadow-[0_0_0_3px_var(--platform-accent-light)]",
          className
        )}
        {...props}
      />
    )
  }
)
Input.displayName = 'Input'
