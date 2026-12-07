import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icon'
import { useFieldControl } from './field'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leadingIcon?: string
  trailingIcon?: string
  error?: boolean
  pill?: boolean
}

/**
 * Pared-down Material 3 Tonal Input.
 * Soft container fill with quiet focus ring instead of heavy bordered boxes.
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, leadingIcon, trailingIcon, error, pill = false, ...rest }, ref) => {
    const { invalid, ...props } = useFieldControl(rest)
    error = error ?? invalid
    return (
      <div className="relative flex w-full items-center">
        {leadingIcon && (
          <Icon
            name={leadingIcon}
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
        )}
        <input
          ref={ref}
          className={cn(
            'block h-(--control-h) w-full bg-field px-3.5 text-[13.5px] text-on-surface placeholder:text-on-surface-muted transition-[box-shadow,background-color] duration-100 outline-none',
            pill ? 'rounded-full' : 'rounded-xl',
            leadingIcon && 'pl-9.5',
            trailingIcon && 'pr-9.5',
            error
              ? 'ring-[1.5px] ring-danger focus:ring-2 focus:ring-danger'
              : 'inset-ring inset-ring-field-edge hover:bg-field-hover focus:bg-field focus:ring-2 focus:ring-primary-ink focus:inset-ring-0',
            'disabled:cursor-not-allowed disabled:opacity-45 disabled:grayscale',
            className
          )}
          {...props}
        />
        {trailingIcon && (
          <Icon
            name={trailingIcon}
            size={18}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
        )}
      </div>
    )
  }
)
Input.displayName = 'Input'
