import * as React from 'react'
import { cn } from '@/lib/utils'
import { STATUS_ICONS, STATUS_TONES, type StatusTone } from './alert'
import { Icon } from './icon'

/**
 * Page- or app-level message (maintenance window, trial ending, offline).
 * Unlike Alert (an inline callout), a Banner spans its container, can carry
 * actions and be dismissed. Compose only the parts a message needs:
 *
 *   <Banner.Root tone="warning">
 *     <Banner.Icon />
 *     <Banner.Content title="Maintenance tonight">Writes pause 02:00–02:30 UTC.</Banner.Content>
 *     <Banner.Actions><Button size="sm">Details</Button></Banner.Actions>
 *     <Banner.Dismiss />
 *   </Banner.Root>
 */

interface BannerContextValue {
  tone: StatusTone
  dismiss: () => void
}

const BannerContext = React.createContext<BannerContextValue | null>(null)

function useBanner() {
  const ctx = React.useContext(BannerContext)
  if (!ctx) throw new Error('Banner parts must be rendered inside <Banner.Root>.')
  return ctx
}

const EXIT_MS = 140

type BannerPhase = 'shown' | 'leaving' | 'dismissed'

export interface BannerRootProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: StatusTone
  /** Controlled visibility. Leave unset to let `Banner.Dismiss` hide it. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

function BannerRoot({
  tone = 'info',
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  className,
  children,
  ...props
}: BannerRootProps) {
  // shown → leaving (exit animation) → dismissed. Dismiss only applies while shown,
  // so repeated clicks can't start a second exit, and the timer lives on the phase.
  const [phase, setPhase] = React.useState<BannerPhase>(defaultOpen ? 'shown' : 'dismissed')
  React.useEffect(() => {
    if (openProp) setPhase('shown')
  }, [openProp])

  const onOpenChangeRef = React.useRef(onOpenChange)
  onOpenChangeRef.current = onOpenChange
  React.useEffect(() => {
    if (phase !== 'leaving') return
    const timer = window.setTimeout(() => {
      setPhase('dismissed')
      onOpenChangeRef.current?.(false)
    }, EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  const dismiss = React.useCallback(() => setPhase((p) => (p === 'shown' ? 'leaving' : p)), [])
  const ctx = React.useMemo(() => ({ tone, dismiss }), [tone, dismiss])
  const visible = openProp ?? phase !== 'dismissed'
  if (!visible) return null

  return (
    <BannerContext.Provider value={ctx}>
      <div
        role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
        data-state={phase === 'leaving' ? 'closed' : 'open'}
        data-tone={tone}
        className={cn(
          'banner flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-4 py-2.5 text-[13px] leading-snug',
          STATUS_TONES[tone],
          className
        )}
        {...props}
      >
        {children}
      </div>
    </BannerContext.Provider>
  )
}

function BannerIcon({ name, className }: { name?: string; className?: string }) {
  const { tone } = useBanner()
  return <Icon name={name ?? STATUS_ICONS[tone]} size={18} className={cn('shrink-0', className)} />
}

export interface BannerContentProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: React.ReactNode
}

function BannerContent({ title, className, children, ...props }: BannerContentProps) {
  return (
    <div className={cn('min-w-0 flex-1 basis-56', className)} {...props}>
      {title && <span className="font-semibold">{title}</span>}
      {title && children && ' '}
      {children && <span className="opacity-90">{children}</span>}
    </div>
  )
}

function BannerActions({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex shrink-0 flex-wrap items-center gap-2', className)} {...props} />
}

function BannerDismiss({ label = 'Dismiss', className }: { label?: string; className?: string }) {
  const { dismiss } = useBanner()
  return (
    <button
      type="button"
      onClick={dismiss}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-75 transition-[opacity,background-color] duration-100 hover:bg-on-surface/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink',
        className
      )}
    >
      <Icon name="close" size={16} />
    </button>
  )
}

export const Banner = {
  Root: BannerRoot,
  Icon: BannerIcon,
  Content: BannerContent,
  Actions: BannerActions,
  Dismiss: BannerDismiss,
}

export { useBanner }
