import * as React from 'react'
import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { cn } from '@/lib/utils'
import { Button } from './button'
import { Icon } from './icon'
import { useModalLayer } from './modal-layer'
import { Spinner } from './spinner'

export interface ConfirmDialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Optional element that opens the dialog (uncontrolled use). */
  trigger?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** `danger` for destructive, irreversible actions. */
  tone?: 'default' | 'danger'
  /** May return a promise; the dialog shows a busy state until it settles. */
  onConfirm: () => void | Promise<void>
  children?: React.ReactNode
}

/**
 * Confirmation for consequential actions (Radix AlertDialog: focus trapped,
 * Escape cancels, outside clicks don't dismiss). Cancel receives initial focus
 * so Enter never confirms a destructive action by accident.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  onConfirm,
  children,
}: ConfirmDialogProps) {
  const [internalOpen, setInternalOpen] = React.useState(false)
  const isOpen = open ?? internalOpen
  // `confirming` holds the attempt in flight. A close (forced by the modal layer or
  // by a controlling parent) clears it, so a late resolution can't close a reopened dialog.
  const [confirming, setConfirming] = React.useState<symbol | null>(null)
  const confirmingRef = React.useRef(confirming)
  confirmingRef.current = confirming
  const busy = confirming !== null

  const applyOpen = React.useCallback(
    (next: boolean) => {
      if (!next) setConfirming(null)
      if (open === undefined) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [open, onOpenChange]
  )
  // Escape / Cancel are ignored while confirming; the modal layer can still force a close.
  const setOpen = (next: boolean) => {
    if (busy || next === isOpen) return
    applyOpen(next)
  }
  useModalLayer(isOpen, () => applyOpen(false), 'confirm')
  React.useEffect(() => {
    if (!isOpen) setConfirming(null)
  }, [isOpen])

  const handleConfirm = async (event: React.MouseEvent) => {
    event.preventDefault()
    if (busy) return
    const attempt = Symbol('confirm')
    setConfirming(attempt)
    confirmingRef.current = attempt
    try {
      await onConfirm()
      if (confirmingRef.current === attempt) applyOpen(false)
    } catch {
      if (confirmingRef.current === attempt) setConfirming(null)
    }
  }

  return (
    <AlertDialog.Root open={isOpen} onOpenChange={setOpen}>
      {trigger && <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>}
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="m3-overlay fixed inset-0 z-50 bg-black/55" />
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
          <AlertDialog.Content
            className="m3-dialog pointer-events-auto grid w-[min(92vw,440px)] gap-4 rounded-3xl bg-surface-dialog p-6 text-on-surface shadow-2xl ring-1 ring-outline-variant focus:outline-none"
          >
            <div className="flex items-start gap-3">
              {tone === 'danger' && (
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-danger-container text-on-danger-container">
                  <Icon name="warning" size={19} />
                </span>
              )}
              <div className="flex flex-col gap-1">
                <AlertDialog.Title className="text-[17px] font-semibold tracking-[-0.01em]">{title}</AlertDialog.Title>
                {description && (
                  <AlertDialog.Description className="text-[13px] leading-relaxed text-on-surface-variant">
                    {description}
                  </AlertDialog.Description>
                )}
              </div>
            </div>
            {children}
            <div className="flex justify-end gap-2 pt-1">
              <AlertDialog.Cancel asChild>
                <Button variant="neutral" disabled={busy}>
                  {cancelLabel}
                </Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button
                  variant={tone === 'danger' ? 'danger' : 'filled'}
                  onClick={handleConfirm}
                  disabled={busy}
                  className={cn(tone === 'danger' && 'bg-danger text-surface hover:opacity-90')}
                >
                  {busy && <Spinner />}
                  {confirmLabel}
                </Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </div>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
