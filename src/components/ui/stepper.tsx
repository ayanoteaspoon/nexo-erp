import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from './button'
import { Icon } from './icon'

/* -------------------------------------------------------------------------- */
/* Stepper — compound { state, actions, meta } wizard / multi-step flow        */
/* -------------------------------------------------------------------------- */

export interface StepperState {
  step: number
  count: number
}

export interface StepperActions {
  goTo: (index: number) => void
  next: () => void
  prev: () => void
}

export interface StepperMeta {
  orientation: 'horizontal' | 'vertical'
  linear: boolean
}

export interface StepperContextValue {
  state: StepperState
  actions: StepperActions
  meta: StepperMeta
}

const StepperContext = React.createContext<StepperContextValue | null>(null)

export function useStepper(): StepperContextValue {
  const ctx = React.useContext(StepperContext)
  if (!ctx) throw new Error('Stepper primitives must be rendered inside <Stepper.Root>.')
  return ctx
}

export interface StepperRootProps {
  step: number
  onStepChange: (step: number) => void
  count: number
  orientation?: 'horizontal' | 'vertical'
  /** When true, only completed or current steps are clickable from the header. */
  linear?: boolean
  className?: string
  children: React.ReactNode
}

/**
 * Multi-step flow provider. Lift `<Stepper.Root>` above custom panels or
 * external wizard footers so any sibling can read `state.step` or call
 * `actions.next()` / `actions.prev()`.
 */
export function StepperRoot({
  step,
  onStepChange,
  count,
  orientation = 'horizontal',
  linear = false,
  className,
  children,
}: StepperRootProps) {
  const stepRef = React.useRef(step)
  stepRef.current = step
  const onChangeRef = React.useRef(onStepChange)
  onChangeRef.current = onStepChange

  const actions = React.useMemo<StepperActions>(
    () => ({
      goTo: (index) => {
        const clamped = Math.max(0, Math.min(count - 1, index))
        onChangeRef.current(clamped)
      },
      next: () => onChangeRef.current(Math.min(count - 1, stepRef.current + 1)),
      prev: () => onChangeRef.current(Math.max(0, stepRef.current - 1)),
    }),
    [count]
  )

  const state = React.useMemo(() => ({ step, count }), [step, count])
  const meta = React.useMemo(() => ({ orientation, linear }), [orientation, linear])
  const value = React.useMemo(() => ({ state, actions, meta }), [state, actions, meta])

  return (
    <StepperContext.Provider value={value}>
      <div className={cn('flex flex-col gap-4', className)}>{children}</div>
    </StepperContext.Provider>
  )
}

export function StepperList({ className, ...props }: React.HTMLAttributes<HTMLOListElement>) {
  const { meta } = useStepper()
  return (
    <ol
      role="list"
      className={cn(
        meta.orientation === 'vertical'
          ? 'flex flex-col gap-2'
          : 'flex flex-wrap items-center gap-y-2',
        className
      )}
      {...props}
    />
  )
}

export interface StepperStepProps {
  index: number
  title: React.ReactNode
  description?: React.ReactNode
  status?: 'error'
  className?: string
}

export function StepperStep({ index, title, description, status, className }: StepperStepProps) {
  const { state, actions, meta } = useStepper()
  const isCurrent = state.step === index
  const isDone = state.step > index
  const isError = status === 'error'
  const isLast = index === state.count - 1
  const canJump = !meta.linear || isDone || isCurrent

  return (
    <li
      className={cn(
        'flex items-center',
        meta.orientation === 'horizontal' && !isLast && 'min-w-0 flex-1',
        className
      )}
    >
      <button
        type="button"
        disabled={!canJump}
        aria-current={isCurrent ? 'step' : undefined}
        onClick={() => canJump && actions.goTo(index)}
        className={cn(
          'group flex items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-colors outline-none',
          canJump ? 'cursor-pointer hover:bg-surface-container-high/70' : 'cursor-default',
          'focus-visible:ring-2 focus-visible:ring-primary-ink'
        )}
      >
        <span
          className={cn(
            'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-semibold tabular-nums transition-colors',
            isError
              ? 'bg-danger-container text-on-danger-container ring-1 ring-danger/60'
              : isCurrent
                ? 'bg-control text-on-control'
                : isDone
                  ? 'bg-tertiary-container text-on-tertiary-container'
                  : 'bg-surface-container-high text-on-surface-muted ring-1 ring-outline-variant'
          )}
        >
          {isError ? (
            <Icon name="priority_high" size={15} />
          ) : isDone ? (
            <Icon name="check" size={15} />
          ) : (
            index + 1
          )}
        </span>
        <span className="min-w-0">
          <span
            className={cn(
              'block truncate text-[13px] font-medium',
              isCurrent ? 'text-on-surface' : isDone ? 'text-on-surface-variant' : 'text-on-surface-muted'
            )}
          >
            {title}
          </span>
          {description && (
            <span className="block truncate text-[11.5px] text-on-surface-muted">{description}</span>
          )}
        </span>
      </button>

      {meta.orientation === 'horizontal' && !isLast && (
        <div
          aria-hidden="true"
          className={cn(
            'mx-2 hidden h-px min-w-4 flex-1 transition-colors sm:block',
            isDone ? 'bg-tertiary' : 'bg-outline-variant'
          )}
        />
      )}
    </li>
  )
}

export function StepperContent({
  index,
  className,
  children,
}: {
  index: number
  className?: string
  children: React.ReactNode
}) {
  const { state } = useStepper()
  if (state.step !== index) return null
  return <div className={cn('rounded-2xl bg-surface-container/60 p-4 ring-1 ring-outline-variant/60', className)}>{children}</div>
}

export function StepperActionsBar({
  onFinish,
  finishLabel = 'Finish',
  nextLabel = 'Continue',
  backLabel = 'Back',
  className,
}: {
  onFinish?: () => void
  finishLabel?: string
  nextLabel?: string
  backLabel?: string
  className?: string
}) {
  const { state, actions } = useStepper()
  const isFirst = state.step === 0
  const isLast = state.step === state.count - 1
  return (
    <div className={cn('flex items-center justify-between gap-2', className)}>
      <Button type="button" variant="neutral" size="sm" disabled={isFirst} onClick={actions.prev}>
        <Icon name="arrow_back" size={15} />
        {backLabel}
      </Button>
      <span className="font-mono text-[11px] tabular-nums text-on-surface-muted">
        Step {state.step + 1} / {state.count}
      </span>
      {isLast ? (
        <Button type="button" variant="filled" size="sm" onClick={onFinish}>
          <Icon name="check" size={15} />
          {finishLabel}
        </Button>
      ) : (
        <Button type="button" variant="filled" size="sm" onClick={actions.next}>
          {nextLabel}
          <Icon name="arrow_forward" size={15} />
        </Button>
      )}
    </div>
  )
}

export const Stepper = {
  Root: StepperRoot,
  List: StepperList,
  Step: StepperStep,
  Content: StepperContent,
  Actions: StepperActionsBar,
}

/* -------------------------------------------------------------------------- */
/* Timeline — chronological activity / audit / order tracking                  */
/* -------------------------------------------------------------------------- */

export type TimelineTone = 'default' | 'tonal' | 'success' | 'warning' | 'danger'

const DOT_TONES: Record<TimelineTone, string> = {
  default: 'bg-surface-container-highest text-on-surface-variant ring-outline-variant',
  tonal: 'bg-primary-container text-on-primary-container ring-primary-container-edge',
  success: 'bg-tertiary-container text-on-tertiary-container ring-tertiary/30',
  warning: 'bg-warning-container text-on-warning-container ring-warning/30',
  danger: 'bg-danger-container text-on-danger-container ring-danger/30',
}

export function TimelineRoot({ className, ...props }: React.HTMLAttributes<HTMLOListElement>) {
  return <ol className={cn('relative flex flex-col', className)} {...props} />
}

export interface TimelineItemProps {
  icon?: string
  tone?: TimelineTone
  title: React.ReactNode
  timestamp?: React.ReactNode
  description?: React.ReactNode
  /** Omit the vertical connector line on the last entry. */
  last?: boolean
  className?: string
  children?: React.ReactNode
}

export function TimelineItem({
  icon,
  tone = 'default',
  title,
  timestamp,
  description,
  last = false,
  className,
  children,
}: TimelineItemProps) {
  return (
    <li className={cn('relative flex gap-3', !last && 'pb-4', className)}>
      <div className="flex flex-col items-center">
        <span
          className={cn(
            'relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-1',
            DOT_TONES[tone]
          )}
        >
          {icon ? <Icon name={icon} size={14} /> : <span className="h-2 w-2 rounded-full bg-current" />}
        </span>
        {!last && <span aria-hidden="true" className="mt-1 w-px flex-1 bg-outline-variant/80" />}
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <span className="text-[13px] font-medium text-on-surface">{title}</span>
          {timestamp && (
            <span className="font-mono text-[11px] tabular-nums text-on-surface-muted">{timestamp}</span>
          )}
        </div>
        {description && (
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-on-surface-variant">{description}</p>
        )}
        {children && <div className="mt-2">{children}</div>}
      </div>
    </li>
  )
}

export const Timeline = {
  Root: TimelineRoot,
  Item: TimelineItem,
}
