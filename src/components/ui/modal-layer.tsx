import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'

/**
 * The app's modal layer. Every Signal modal root (Dialog, Sheet, Drawer,
 * ConfirmDialog, CommandPalette) claims it while open. The only stack allowed
 * is a confirm over a generic modal ("Discard changes?" over a form); any
 * other open closes what's there first (close-then-open). Non-modal layers
 * (popovers, menus, selects, tooltips, hover cards) don't take part, so they
 * work freely on top of any modal.
 *
 * Module state, not React state: nothing renders from it, it only decides
 * which modals to close, so no provider and no re-renders.
 */
export type ModalKind = 'modal' | 'confirm'

export interface ModalHolder {
  readonly id: symbol
  readonly kind: ModalKind
  readonly close: () => void
}

export type ModalLayer =
  | { depth: 0 }
  | { depth: 1; top: ModalHolder }
  | { depth: 2; base: ModalHolder & { kind: 'modal' }; confirm: ModalHolder & { kind: 'confirm' } }

export type ModalLayerEvent = { type: 'claim'; holder: ModalHolder } | { type: 'release'; id: symbol }

const isModal = (h: ModalHolder): h is ModalHolder & { kind: 'modal' } => h.kind === 'modal'
const isConfirm = (h: ModalHolder): h is ModalHolder & { kind: 'confirm' } => h.kind === 'confirm'

/** Pure transition: the next layer and the holders that must close to reach it. */
export function modalLayerTransition(layer: ModalLayer, event: ModalLayerEvent): { next: ModalLayer; close: ModalHolder[] } {
  if (event.type === 'release') {
    switch (layer.depth) {
      case 0:
        return { next: layer, close: [] }
      case 1:
        return layer.top.id === event.id ? { next: { depth: 0 }, close: [] } : { next: layer, close: [] }
      case 2:
        if (layer.confirm.id === event.id) return { next: { depth: 1, top: layer.base }, close: [] }
        // A confirm belongs to the modal under it.
        if (layer.base.id === event.id) return { next: { depth: 0 }, close: [layer.confirm] }
        return { next: layer, close: [] }
    }
  }

  const h = event.holder
  switch (layer.depth) {
    case 0:
      return { next: { depth: 1, top: h }, close: [] }
    case 1:
      if (layer.top.id === h.id) return { next: layer, close: [] }
      if (isConfirm(h) && isModal(layer.top)) return { next: { depth: 2, base: layer.top, confirm: h }, close: [] }
      return { next: { depth: 1, top: h }, close: [layer.top] }
    case 2:
      if (layer.base.id === h.id || layer.confirm.id === h.id) return { next: layer, close: [] }
      if (isConfirm(h)) return { next: { depth: 2, base: layer.base, confirm: h }, close: [layer.confirm] }
      return { next: { depth: 1, top: h }, close: [layer.confirm, layer.base] }
  }
}

let layer: ModalLayer = { depth: 0 }

function sendModalLayer(event: ModalLayerEvent) {
  const { next, close } = modalLayerTransition(layer, event)
  layer = next
  close.forEach((h) => h.close())
}

/** Claims the layer while `open`. `forceClose` must close the modal unconditionally. */
export function useModalLayer(open: boolean, forceClose: () => void, kind: ModalKind = 'modal') {
  const [id] = React.useState(() => Symbol('modal'))
  const closeRef = React.useRef(forceClose)
  closeRef.current = forceClose
  React.useLayoutEffect(() => {
    if (!open) return
    sendModalLayer({ type: 'claim', holder: { id, kind, close: () => closeRef.current() } })
    return () => sendModalLayer({ type: 'release', id })
  }, [open, id, kind])
}

/**
 * Radix Dialog root that takes part in the modal layer. Works controlled
 * (`open` + `onOpenChange`) or uncontrolled (`defaultOpen`, Trigger).
 */
export function LayeredDialogRoot({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  modal = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen)
  const open = openProp ?? uncontrolled
  const onOpenChangeRef = React.useRef(onOpenChange)
  onOpenChangeRef.current = onOpenChange
  const controlled = openProp !== undefined
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!controlled) setUncontrolled(next)
      onOpenChangeRef.current?.(next)
    },
    [controlled]
  )
  useModalLayer(modal && open, () => setOpen(false))
  return <DialogPrimitive.Root open={open} onOpenChange={setOpen} modal={modal} {...props} />
}
