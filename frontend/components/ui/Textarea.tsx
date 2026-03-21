import React, { forwardRef } from 'react'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  bare?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', bare, ...props }, ref) => {
    if (bare) {
      return (
        <textarea
          ref={ref}
          className={`w-full border-none outline-none resize-none bg-transparent leading-[1.8] font-sans text-text-main ${className}`}
          {...props}
        />
      )
    }

    return (
      <textarea
        ref={ref}
        className={`w-full border border-border rounded-lg py-2.5 px-3 font-sans text-[12.5px] text-text-main bg-secondary outline-none resize-none leading-[1.75] transition-colors duration-150 placeholder:text-[#CCC] focus:border-primary focus:bg-white focus:shadow-[0_0_0_3px_rgba(255,36,66,0.08)] ${className}`}
        {...props}
      />
    )
  }
)
Textarea.displayName = 'Textarea'
