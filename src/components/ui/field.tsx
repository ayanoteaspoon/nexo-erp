import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

interface FieldContextValue {
  id: string
  describedBy?: string
  invalid: boolean
  required: boolean
}

const FieldContext = React.createContext<FieldContextValue | null>(null)

/**
 * Wires a control to its Field: id (for the label), aria-describedby
 * (description + error), aria-invalid and aria-required. Every Signal
 * control calls this, so any control dropped in a Field is labelled.
 */
export function useFieldControl<
  P extends {
    id?: string
    'aria-describedby'?: string
    'aria-invalid'?: React.AriaAttributes['aria-invalid']
    'aria-required'?: React.AriaAttributes['aria-required']
  },
>(props: P): P & { invalid: boolean } {
  const field = React.useContext(FieldContext)
  if (!field) return { ...props, invalid: props['aria-invalid'] === true || props['aria-invalid'] === 'true' }
  return {
    ...props,
    id: props.id ?? field.id,
    'aria-describedby': cn(field.describedBy, props['aria-describedby']) || undefined,
    'aria-invalid': props['aria-invalid'] ?? (field.invalid || undefined),
    'aria-required': props['aria-required'] ?? (field.required || undefined),
    invalid: field.invalid,
  }
}

export interface FieldProps {
  label: React.ReactNode
  /** Helper text under the control. Hidden while an error shows. */
  description?: React.ReactNode
  /** Validation message. Its presence marks the control invalid. */
  error?: React.ReactNode
  required?: boolean
  /** Right-aligned hint beside the label, e.g. a character count. */
  hint?: React.ReactNode
  className?: string
  children: React.ReactNode
}

/**
 * Form field: label · control · description or error.
 * Errors replace the description (never both) and carry an icon,
 * so state never relies on color alone.
 */
export function Field({ label, description, error, required = false, hint, className, children }: FieldProps) {
  const id = React.useId()
  const descId = `${id}-desc`
  const errId = `${id}-err`
  const invalid = Boolean(error)
  const describedBy = invalid ? errId : description ? descId : undefined

  return (
    <FieldContext.Provider value={{ id, describedBy, invalid, required }}>
      <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="text-[12.5px] font-semibold text-on-surface">
            {label}
            {required && (
              <span aria-hidden="true" className="ml-0.5 text-danger">
                *
              </span>
            )}
          </label>
          {hint && <span className="text-[11.5px] tabular-nums text-on-surface-muted">{hint}</span>}
        </div>
        {children}
        {invalid ? (
          <p id={errId} role="alert" className="flex items-start gap-1 text-[12px] font-medium text-danger">
            <Icon name="error" size={15} className="mt-px" />
            <span>{error}</span>
          </p>
        ) : (
          description && (
            <p id={descId} className="text-[12px] text-on-surface-muted">
              {description}
            </p>
          )
        )}
      </div>
    </FieldContext.Provider>
  )
}
