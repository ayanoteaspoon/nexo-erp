import * as React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AuthDialog, authFlowReducer, initialAuthFlow, parseEmail, type AuthFlow, type Email } from '@/components/ui/auth-dialog'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { pickRangeDay, hoverRangeDay, IDLE_DRAFT, rangeDraftPreview } from '@/components/ui/date-picker'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { modalLayerTransition, type ModalHolder, type ModalLayer } from '@/components/ui/modal-layer'
import { FileUpload, useFileUpload } from '@/components/ui/file-upload'
import { HoverCard, HoverCardContent, HoverCardTrigger, hoverCardTransition, type HoverCardEvent, type HoverCardState } from '@/components/ui/hover-card'
import { overlayTransition } from '@/lib/use-overlay'
import { appShellTransition, initialShellState } from '@/components/patterns/app-shell'

describe('App overlay: one at a time, close-then-open', () => {
  it('opening replaces, a stale close is a no-op, toggle closes itself or takes over', () => {
    expect(overlayTransition('settings', { type: 'open', overlay: 'apiKey' })).toBe('apiKey')
    expect(overlayTransition('apiKey', { type: 'close', overlay: 'settings' })).toBe('apiKey')
    expect(overlayTransition('command', { type: 'toggle', overlay: 'command' })).toBeNull()
    expect(overlayTransition('settings', { type: 'toggle', overlay: 'command' })).toBe('command')
  })
})

describe('Modal layer', () => {
  it('opening a second modal closes the first instead of stacking', () => {
    function Two({ bOpen }: { bOpen: boolean }) {
      return (
        <>
          <Dialog defaultOpen>
            <DialogContent aria-describedby={undefined}>
              <DialogTitle>A</DialogTitle>
            </DialogContent>
          </Dialog>
          <Dialog open={bOpen}>
            <DialogContent aria-describedby={undefined}>
              <DialogTitle>B</DialogTitle>
            </DialogContent>
          </Dialog>
        </>
      )
    }
    const { rerender } = render(<Two bOpen={false} />)
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    rerender(<Two bOpen />)
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(screen.getByRole('dialog', { name: 'B' })).toBeInTheDocument()
  })
})

describe('Modal layer rules', () => {
  const holder = (kind: ModalHolder['kind']): ModalHolder => ({ id: Symbol(kind), kind, close: () => {} })
  const form = holder('modal')
  const other = holder('modal')
  const discard = holder('confirm')
  const another = holder('confirm')
  const claim = (layer: ModalLayer, h: ModalHolder) => modalLayerTransition(layer, { type: 'claim', holder: h })

  it('allows only a confirm over a generic modal; everything else is close-then-open', () => {
    const one = claim({ depth: 0 }, form).next
    expect(claim(one, discard)).toEqual({ next: { depth: 2, base: form, confirm: discard }, close: [] })
    expect(claim(one, other)).toEqual({ next: { depth: 1, top: other }, close: [form] })

    const confirmAlone = claim({ depth: 0 }, discard).next
    expect(claim(confirmAlone, form)).toEqual({ next: { depth: 1, top: form }, close: [discard] })
    expect(claim(confirmAlone, another)).toEqual({ next: { depth: 1, top: another }, close: [discard] })

    const stacked: ModalLayer = { depth: 2, base: form as ModalHolder & { kind: 'modal' }, confirm: discard as ModalHolder & { kind: 'confirm' } }
    expect(claim(stacked, another)).toEqual({ next: { ...stacked, confirm: another }, close: [discard] })
    expect(claim(stacked, other)).toEqual({ next: { depth: 1, top: other }, close: [discard, form] })
  })

  it('closing the modal under a confirm closes the confirm too; closing the confirm keeps the modal', () => {
    const stacked: ModalLayer = { depth: 2, base: form as ModalHolder & { kind: 'modal' }, confirm: discard as ModalHolder & { kind: 'confirm' } }
    expect(modalLayerTransition(stacked, { type: 'release', id: discard.id })).toEqual({ next: { depth: 1, top: form }, close: [] })
    expect(modalLayerTransition(stacked, { type: 'release', id: form.id })).toEqual({ next: { depth: 0 }, close: [discard] })
  })

  it('renders a ConfirmDialog over an open Dialog without closing it', () => {
    function Harness({ confirm }: { confirm: boolean }) {
      return (
        <>
          <Dialog open>
            <DialogContent aria-describedby={undefined}>
              <DialogTitle>Edit item</DialogTitle>
            </DialogContent>
          </Dialog>
          <ConfirmDialog open={confirm} title="Discard changes?" onConfirm={() => {}} />
        </>
      )
    }
    const { rerender } = render(<Harness confirm={false} />)
    rerender(<Harness confirm />)
    expect(screen.getByRole('dialog', { name: 'Edit item', hidden: true })).toHaveAttribute('data-state', 'open')
    expect(screen.getByRole('alertdialog', { name: 'Discard changes?' })).toBeInTheDocument()
  })
})

describe('AuthDialog flow', () => {
  const email = parseEmail('ops@corp.io') as Email

  it('rejects events that do not apply to the current step', () => {
    const pending: AuthFlow = { ...initialAuthFlow('login'), pending: 'google' }
    expect(authFlowReducer(pending, { type: 'start', provider: 'github' })).toBe(pending)
    expect(authFlowReducer(pending, { type: 'setMode', mode: 'register' })).toBe(pending)
    expect(authFlowReducer(pending, { type: 'requireTwoFactor', email })).toBe(pending)

    const register = initialAuthFlow('register')
    expect(authFlowReducer(register, { type: 'requireTwoFactor', email })).toBe(register)
    expect(authFlowReducer(register, { type: 'setCode', code: 'ABC' })).toBe(register)
    expect(authFlowReducer(register, { type: 'back' })).toBe(register)

    const twoFactor = authFlowReducer(initialAuthFlow('login'), { type: 'requireTwoFactor', email })
    expect(twoFactor).toEqual({ step: 'twoFactor', email, code: '', error: null })
    expect(authFlowReducer(twoFactor, { type: 'start', provider: 'google' })).toBe(twoFactor)
  })

  it('only builds an Email from a valid address', () => {
    expect(parseEmail('  ops@corp.io ')).toBe('ops@corp.io')
    expect(parseEmail('ops@corp')).toBeNull()
    expect(parseEmail('@corp.io')).toBeNull()
  })

  it('never completes a sign-in after the dialog was closed', () => {
    vi.useFakeTimers()
    const onSuccess = vi.fn()
    function Harness() {
      const [open, setOpen] = React.useState(true)
      return (
        <>
          <button onClick={() => setOpen(false)}>parent close</button>
          <AuthDialog open={open} onOpenChange={setOpen} onSuccess={onSuccess} />
        </>
      )
    }
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }))
    act(() => {
      fireEvent.click(screen.getByText('parent close'))
    })
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(onSuccess).not.toHaveBeenCalled()
    vi.useRealTimers()
  })
})

describe('ConfirmDialog', () => {
  it('a confirmation that resolves after a close/reopen does not close the reopened dialog', async () => {
    let resolve!: () => void
    const onConfirm = () => new Promise<void>((r) => (resolve = r))
    function Harness() {
      const [open, setOpen] = React.useState(true)
      return (
        <>
          <button onClick={() => setOpen((o) => !o)}>parent toggle</button>
          <ConfirmDialog open={open} onOpenChange={setOpen} title="Delete?" onConfirm={onConfirm} />
        </>
      )
    }
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))
    act(() => fireEvent.click(screen.getByText('parent toggle')))
    act(() => fireEvent.click(screen.getByText('parent toggle')))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeEnabled()
    await act(async () => resolve())
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })
})

describe('Range draft', () => {
  const d = (day: number) => new Date(2026, 10, day)

  it('starts, restarts on an earlier day, and completes on a later one', () => {
    const first = pickRangeDay(IDLE_DRAFT, d(10))
    expect(first.kind).toBe('started')
    if (first.kind !== 'started') return
    const restarted = pickRangeDay(first.draft, d(4))
    expect(restarted).toMatchObject({ kind: 'started', range: { from: d(4), to: undefined } })
    expect(pickRangeDay(first.draft, d(14))).toEqual({ kind: 'completed', range: { from: d(10), to: d(14) } })
  })

  it('previews only forward hovers while picking the end, and ignores hover when idle', () => {
    expect(hoverRangeDay(IDLE_DRAFT, d(3))).toBe(IDLE_DRAFT)
    const started = pickRangeDay(IDLE_DRAFT, d(10))
    if (started.kind !== 'started') throw new Error('expected a draft')
    expect(rangeDraftPreview(hoverRangeDay(started.draft, d(12)), undefined)).toEqual({ from: d(10), to: d(12) })
    expect(rangeDraftPreview(hoverRangeDay(started.draft, d(8)), undefined)).toEqual({ from: d(10), to: undefined })
  })
})

describe('FileUpload phases', () => {
  it('a new phase drops the previous phase data and clamps progress', () => {
    function Driver() {
      const { state, actions } = useFileUpload()
      const id = state.files[0]?.id
      return (
        <>
          <button onClick={() => actions.updateFile(id, { status: 'uploading', progress: 150 })}>up</button>
          <button onClick={() => actions.updateFile(id, { status: 'error', error: 'Network lost' })}>fail</button>
          <output data-testid="entry">{JSON.stringify({ ...state.files[0], file: undefined })}</output>
        </>
      )
    }
    render(
      <FileUpload.Root defaultFiles={[new File(['x'], 'a.txt', { type: 'text/plain' })]}>
        <Driver />
      </FileUpload.Root>
    )
    const entry = () => JSON.parse(screen.getByTestId('entry').textContent!)
    fireEvent.click(screen.getByText('up'))
    expect(entry()).toMatchObject({ status: 'uploading', progress: 100 })
    fireEvent.click(screen.getByText('fail'))
    expect(entry()).toMatchObject({ status: 'error', error: 'Network lost' })
    expect(entry()).not.toHaveProperty('progress')
  })
})

describe('HoverCard: hover or press, whichever comes first', () => {
  const run = (events: HoverCardEvent[], from: HoverCardState = 'closed') => events.reduce(hoverCardTransition, from)

  it('hover opens after the delay and closes after leaving; a press pins it', () => {
    expect(run(['enter', 'elapsed'])).toBe('hovered')
    expect(run(['enter', 'leave'])).toBe('closed')
    expect(run(['enter', 'elapsed', 'leave', 'enter'])).toBe('hovered')
    expect(run(['enter', 'elapsed', 'leave', 'elapsed'])).toBe('closed')
    expect(run(['enter', 'press', 'leave', 'elapsed'])).toBe('pinned')
    expect(run(['press'])).toBe('pinned')
    expect(run(['press', 'press'])).toBe('closed')
    expect(run(['enter', 'elapsed', 'dismiss'])).toBe('closed')
  })

  function pointer(el: Element, type: 'pointerover' | 'pointerout', pointerType: string) {
    const ev = new MouseEvent(type, { bubbles: true, relatedTarget: type === 'pointerout' ? document.body : null })
    Object.defineProperty(ev, 'pointerType', { value: pointerType })
    fireEvent(el, ev)
  }

  function Card() {
    return (
      <HoverCard openDelay={300} closeDelay={100}>
        <HoverCardTrigger asChild>
          <button type="button">@Perlica</button>
        </HoverCardTrigger>
        <HoverCardContent aria-label="Profile">Perlica Vance</HoverCardContent>
      </HoverCard>
    )
  }

  it('mouse: opens after the delay, a click during the wait opens at once and survives leaving', () => {
    vi.useFakeTimers()
    render(<Card />)
    const trigger = screen.getByRole('button', { name: '@Perlica' })
    pointer(trigger, 'pointerover', 'mouse')
    act(() => vi.advanceTimersByTime(200))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(150))
    expect(screen.getByRole('dialog', { name: 'Profile' })).toBeInTheDocument()
    pointer(trigger, 'pointerout', 'mouse')
    act(() => vi.advanceTimersByTime(150))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    pointer(trigger, 'pointerover', 'mouse')
    fireEvent.click(trigger)
    expect(screen.getByRole('dialog', { name: 'Profile' })).toBeInTheDocument()
    pointer(trigger, 'pointerout', 'mouse')
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByRole('dialog', { name: 'Profile' })).toBeInTheDocument()
    vi.useRealTimers()
  })

  it('pen: a stylus hovering above the screen (S Pen) opens it like a mouse', () => {
    vi.useFakeTimers()
    render(<Card />)
    const trigger = screen.getByRole('button', { name: '@Perlica' })
    pointer(trigger, 'pointerover', 'pen')
    act(() => vi.advanceTimersByTime(350))
    expect(screen.getByRole('dialog', { name: 'Profile' })).toBeInTheDocument()
    pointer(trigger, 'pointerout', 'pen')
    act(() => vi.advanceTimersByTime(200))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    vi.useRealTimers()
  })

  it('touch: the pointer never counts as hover; a tap opens and a second tap closes', () => {
    vi.useFakeTimers()
    render(<Card />)
    const trigger = screen.getByRole('button', { name: '@Perlica' })
    pointer(trigger, 'pointerover', 'touch')
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(trigger)
    expect(screen.getByRole('dialog', { name: 'Profile' })).toBeInTheDocument()
    fireEvent.click(trigger)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    vi.useRealTimers()
  })
})

describe('AppShell: a rail or a drawer, never both', () => {
  it('starts each layout at rest: compact collapses the rail and closes the inspector', () => {
    expect(initialShellState('wide')).toEqual({ layout: 'wide', collapsed: false, inspectorOpen: true })
    expect(initialShellState('compact')).toEqual({ layout: 'compact', collapsed: true, inspectorOpen: false })
    expect(initialShellState('narrow')).toEqual({ layout: 'narrow', drawerOpen: false, inspectorOpen: false })
  })

  it('ignores a drawer on rail layouts and a collapse on phones', () => {
    const wide = initialShellState('wide')
    expect(appShellTransition(wide, { type: 'drawer', open: true })).toBe(wide)
    const phone = initialShellState('narrow')
    expect(appShellTransition(phone, { type: 'collapse', collapsed: true })).toBe(phone)
  })

  it('leaving the phone layout drops an open drawer', () => {
    const open = appShellTransition(initialShellState('narrow'), { type: 'drawer', open: true })
    expect(open).toMatchObject({ drawerOpen: true })
    expect(appShellTransition(open, { type: 'layout', layout: 'compact' })).toEqual(initialShellState('compact'))
  })

  it('returns the same state for no-op events, so subscribers do not re-render', () => {
    const wide = initialShellState('wide')
    expect(appShellTransition(wide, { type: 'collapse', collapsed: false })).toBe(wide)
    expect(appShellTransition(wide, { type: 'layout', layout: 'wide' })).toBe(wide)
  })
})
