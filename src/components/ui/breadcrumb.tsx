import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export function Breadcrumb({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return <nav aria-label="breadcrumb" className={cn('flex items-center', className)} {...props} />
}

export function BreadcrumbList({ className, ...props }: React.HTMLAttributes<HTMLOListElement>) {
  return (
    <ol
      className={cn('flex flex-wrap items-center gap-1 text-[13px] text-on-surface-variant', className)}
      {...props}
    />
  )
}

export function BreadcrumbItem({ className, ...props }: React.LiHTMLAttributes<HTMLLIElement>) {
  return <li className={cn('inline-flex items-center gap-1', className)} {...props} />
}

export function BreadcrumbLink({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        'cursor-pointer rounded-full px-2 py-0.5 transition-colors duration-100 hover:bg-surface-container-high hover:text-on-surface',
        className
      )}
      {...props}
    />
  )
}

export function BreadcrumbPage({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      aria-current="page"
      className={cn('px-2 py-0.5 font-medium text-on-surface', className)}
      {...props}
    />
  )
}

export function BreadcrumbSeparator() {
  return <Icon name="chevron_right" size={16} className="text-on-surface-muted" />
}
