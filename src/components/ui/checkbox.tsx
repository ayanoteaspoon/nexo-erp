import * as React from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { cn } from '@/lib/utils'

/**
 * Material 3 Checkbox (Radix Checkbox primitive).
 * 18px rounded-[4px] box with subtle hover halo and crisp check/indeterminate marks.
 */
export const Checkbox = React.forwardRef<
  React.ComponentRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      'peer inline-flex h-[18px] w-[18px] shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-2 border-outline p-0 leading-none transition-all duration-100 hover:ring-[6px] hover:ring-on-surface/10 focus-visible:outline-none focus-visible:ring-[6px] focus-visible:ring-primary-ink disabled:cursor-not-allowed disabled:opacity-45 disabled:grayscale',
      'data-[state=checked]:border-control data-[state=checked]:bg-control data-[state=checked]:text-on-control',
      'data-[state=indeterminate]:border-control data-[state=indeterminate]:bg-control data-[state=indeterminate]:text-on-control',
      className
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator className="flex items-center justify-center">
      {props.checked === 'indeterminate' ? (
        <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M2.5 6h7" />
        </svg>
      ) : (
        <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.2 6.2 4.8 8.8 9.8 3.3" />
        </svg>
      )}
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
))
Checkbox.displayName = 'Checkbox'
