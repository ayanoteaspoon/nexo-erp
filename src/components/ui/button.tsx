import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

/**
 * Signal Button (shadcn/Radix pattern).
 * - `filled`  → confirm / primary: solid signal yellow, graphite text
 * - `neutral` → cancel / dismiss: plain white plate (light gray in dark mode)
 * - Full pill geometry, tonal fills instead of boxy borders, 100ms transitions
 */
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-colors duration-100 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink disabled:pointer-events-none disabled:opacity-45 disabled:grayscale',
  {
    variants: {
      variant: {
        filled:
          'bg-primary text-on-primary hover:bg-primary-hover active:brightness-95',
        neutral:
          'bg-neutral-action text-on-neutral-action ring-1 ring-outline-variant hover:bg-neutral-action-hover',
        tonal:
          'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container hover:bg-primary-container-hover',
        surface:
          'bg-surface-container-high text-on-surface hover:bg-surface-container-highest',
        outlined:
          'border border-outline-variant bg-transparent text-on-surface hover:bg-surface-container-high',
        ghost:
          'bg-transparent text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
        danger:
          'bg-danger-container text-on-danger-container hover:opacity-90',
      },
      size: {
        sm: 'h-(--btn-sm) px-3 text-xs',
        md: 'h-(--btn-md) px-3.5 text-[13px]',
        lg: 'h-(--btn-lg) px-4 text-sm',
        icon: 'h-(--btn-md) w-(--btn-md) p-0',
        'icon-sm': 'h-(--btn-sm) w-(--btn-sm) p-0',
      },
    },
    defaultVariants: {
      variant: 'ghost',
      size: 'md',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    const classes = cn(buttonVariants({ variant, size, className }))
    if (asChild && React.isValidElement<{ className?: string }>(children)) {
      return React.cloneElement(children, {
        ...(props as Record<string, unknown>),
        ref,
        className: cn(classes, children.props.className),
      } as React.Attributes & { className?: string })
    }
    return (
      <button ref={ref} className={classes} {...props}>
        {children}
      </button>
    )
  }
)
Button.displayName = 'Button'
