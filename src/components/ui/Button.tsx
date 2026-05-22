'use client'
// src/components/ui/Button.tsx
import { forwardRef } from 'react'
import { clsx } from 'clsx'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size    = 'sm' | 'md' | 'lg'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  fullWidth?: boolean
  leftIcon?: React.ReactNode
}

const variantClasses: Record<Variant, string> = {
  primary:   'bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-slate-900 font-bold disabled:bg-slate-600 disabled:text-slate-400',
  secondary: 'bg-slate-700 hover:bg-slate-600 active:bg-slate-800 text-slate-200 border border-slate-600 hover:border-slate-500',
  ghost:     'text-slate-400 hover:text-slate-200 hover:bg-slate-800',
  danger:    'bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40',
}

const sizeClasses: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3.5 text-base rounded-xl',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, fullWidth, leftIcon, children, className, disabled, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 active:scale-95',
        'disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-amber-400/50 focus:outline-none',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading ? (
        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      ) : leftIcon}
      {children}
    </button>
  )
)
Button.displayName = 'Button'
