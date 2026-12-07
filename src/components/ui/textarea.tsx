import * as React from 'react'
import { cn } from '@/lib/utils'
import { useFieldControl } from './field'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...rest }, ref) => {
    const { invalid, ...props } = useFieldControl(rest)
    error = error ?? invalid
    return (
    <textarea
      ref={ref}
      className={cn(
        'block min-h-[88px] w-full resize-y rounded-2xl bg-field px-3.5 py-2.5 text-left text-[13.5px] leading-relaxed text-on-surface placeholder:text-on-surface-muted transition-[box-shadow,background-color] duration-100 outline-none',
        error
          ? 'ring-[1.5px] ring-danger focus:ring-2 focus:ring-danger'
          : 'inset-ring inset-ring-field-edge hover:bg-field-hover focus:bg-field focus:ring-2 focus:ring-primary-ink focus:inset-ring-0',
        'disabled:cursor-not-allowed disabled:opacity-45 disabled:grayscale',
        className
      )}
      {...props}
    />
    )
  }
)
Textarea.displayName = 'Textarea'
