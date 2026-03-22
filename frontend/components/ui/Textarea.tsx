import React, { forwardRef } from 'react'
import clsx from 'clsx'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  bare?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', bare, ...props }, ref) => {
    if (bare) {
      return (
        <textarea
          ref={ref}
          className={clsx(
            "w-full border-none outline-none resize-none bg-transparent leading-relaxed font-sans text-text-main",
            className
          )}
          {...props}
        />
      )
    }

    return (
      <textarea
        ref={ref}
        className={clsx(
          "w-full border border-border/60 rounded-xl py-3 px-3.5 font-sans text-[13px] text-text-main leading-relaxed",
          "bg-white/60 backdrop-blur-sm outline-none resize-none transition-all duration-300 custom-scrollbar",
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
Textarea.displayName = 'Textarea'
