import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button, type ButtonProps } from './button'
import { Icon } from './icon'
import { Tooltip } from './tooltip'

export interface CopyButtonProps extends Omit<ButtonProps, 'onClick' | 'children'> {
  value: string
  label?: string
  copiedLabel?: string
  /** Show text next to the icon when true; icon-only when false. */
  showLabel?: boolean
  timeoutMs?: number
  onCopied?: (value: string) => void
}

/** One-click clipboard copy button with transient check feedback. */
export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  showLabel = false,
  timeoutMs = 1500,
  onCopied,
  variant = 'ghost',
  size,
  className,
  ...props
}: CopyButtonProps) {
  const [copied, setCopied] = React.useState(false)
  const timerRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value)
      }
    } catch {
      // Fallback for restricted contexts (e.g. non-HTTPS preview)
    }
    setCopied(true)
    onCopied?.(value)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setCopied(false), timeoutMs)
  }

  const resolvedSize = size ?? (showLabel ? 'sm' : 'icon-sm')
  const btn = (
    <Button
      type="button"
      variant={copied ? 'tonal' : variant}
      size={resolvedSize}
      aria-label={copied ? copiedLabel : label}
      onClick={handleCopy}
      className={cn(copied && 'text-on-primary-container', className)}
      {...props}
    >
      <Icon name={copied ? 'check' : 'content_copy'} size={15} />
      {showLabel && <span>{copied ? copiedLabel : label}</span>}
    </Button>
  )

  return showLabel ? btn : <Tooltip content={copied ? copiedLabel : label}>{btn}</Tooltip>
}

/** Read-only monospace token/command bar with an integrated CopyButton. */
export function CopyField({
  value,
  label = 'Copy value',
  className,
}: {
  value: string
  label?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex min-h-(--control-h) items-center gap-2 rounded-xl bg-surface-container-high py-1 pl-3 pr-1.5 ring-1 ring-outline-variant/70',
        className
      )}
    >
      <code className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-on-surface select-all">
        {value}
      </code>
      <CopyButton value={value} label={label} variant="surface" />
    </div>
  )
}
