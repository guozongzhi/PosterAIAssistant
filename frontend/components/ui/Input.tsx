import React, { forwardRef } from 'react'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={`w-full border border-border rounded-lg py-[9px] px-3 font-sans text-[12.5px] text-text-main bg-secondary outline-none transition-colors duration-150 placeholder:text-[#CCC] focus:border-primary focus:bg-white focus:shadow-[0_0_0_3px_rgba(255,36,66,0.08)] ${className}`}
        {...props}
      />
    )
  }
)
Input.displayName = 'Input'
