import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export interface EmptyStateProps {
  icon?: string
  title: React.ReactNode
  description?: React.ReactNode
  /** Primary next step (and optionally a secondary one). */
  action?: React.ReactNode
  size?: 'sm' | 'md'
  className?: string
}

/**
 * What a screen says when there's nothing to show: what's missing, why,
 * and the next step. The icon sits in a HUD bracket frame so empty
 * screens across every app read as the same family.
 */
export function EmptyState({ icon = 'inbox', title, description, action, size = 'md', className }: EmptyStateProps) {
  const sm = size === 'sm'
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        sm ? 'gap-2 px-4 py-8' : 'gap-3 px-6 py-14',
        className
      )}
    >
      <div className={cn('relative flex items-center justify-center text-on-surface-variant', sm ? 'h-12 w-12' : 'h-16 w-16')}>
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full text-outline"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M14 4H4v10M50 4h10v10M14 60H4V50M50 60h10V50" />
          <path d="M60 30v4M58 32h4" strokeWidth="1" />
          <rect x="6" y="56" width="4" height="4" fill="var(--signal-yellow)" stroke="none" />
        </svg>
        <Icon name={icon} size={sm ? 22 : 28} />
      </div>
      <div className={cn('flex max-w-sm flex-col', sm ? 'gap-0.5' : 'gap-1')}>
        <p className={cn('font-semibold text-on-surface', sm ? 'text-[13.5px]' : 'text-[15px]')}>{title}</p>
        {description && <p className="text-[12.5px] leading-relaxed text-on-surface-variant">{description}</p>}
      </div>
      {action && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  )
}
