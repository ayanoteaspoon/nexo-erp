import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12.5px] font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        tonal: 'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container',
        surface: 'bg-surface-container-high text-on-surface-variant',
        success: 'bg-tertiary-container text-on-tertiary-container',
        warning: 'bg-warning-container text-on-warning-container',
        danger: 'bg-danger-container text-on-danger-container',
        outlined: 'border border-outline-variant text-on-surface-variant',
      },
    },
    defaultVariants: {
      variant: 'surface',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
