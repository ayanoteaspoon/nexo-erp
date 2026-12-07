import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

/** Tonal fills shared by Alert (inline callout) and Banner (page/app message). */
export const STATUS_TONES = {
  info: 'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container',
  surface: 'bg-surface-container-high text-on-surface',
  success: 'bg-tertiary-container text-on-tertiary-container',
  warning: 'bg-warning-container text-on-warning-container',
  danger: 'bg-danger-container text-on-danger-container',
} as const

export type StatusTone = keyof typeof STATUS_TONES

const alertVariants = cva(
  'relative flex items-start gap-3 rounded-2xl px-4 py-3 text-[13px] leading-relaxed',
  {
    variants: { variant: STATUS_TONES },
    defaultVariants: {
      variant: 'info',
    },
  }
)

export const STATUS_ICONS: Record<StatusTone, string> = {
  info: 'info',
  surface: 'auto_awesome',
  success: 'check_circle',
  warning: 'warning',
  danger: 'error',
}

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {
  icon?: string
  title?: string
}

export function Alert({
  className,
  variant = 'info',
  icon,
  title,
  children,
  ...props
}: AlertProps) {
  const iconName = icon ?? STATUS_ICONS[variant ?? 'info']
  return (
    <div role="alert" className={cn(alertVariants({ variant }), className)} {...props}>
      <Icon name={iconName} size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1 space-y-0.5">
        {title && <div className="font-medium">{title}</div>}
        <div className="opacity-90">{children}</div>
      </div>
    </div>
  )
}
