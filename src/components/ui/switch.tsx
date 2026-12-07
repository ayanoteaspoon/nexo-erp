import * as React from 'react'
import * as SwitchPrimitives from '@radix-ui/react-switch'
import { cn } from '@/lib/utils'

/**
 * Material 3 Switch (Radix Switch primitive).
 * Distinct M3 anatomy: 44x24 pill track, outlined off-state,
 * thumb grows cleanly when checked with a crisp checkmark.
 */
export const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    ref={ref}
    className={cn(
      'peer group inline-flex h-[24px] w-[42px] shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink disabled:cursor-not-allowed disabled:opacity-45 disabled:grayscale',
      'data-[state=unchecked]:border-outline data-[state=unchecked]:bg-surface-container-high',
      'data-[state=checked]:border-control data-[state=checked]:bg-control',
      className
    )}
    {...props}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        'pointer-events-none flex items-center justify-center rounded-full transition-all duration-120',
        'data-[state=unchecked]:h-3.5 data-[state=unchecked]:w-3.5 data-[state=unchecked]:translate-x-[4px] data-[state=unchecked]:bg-on-surface-variant',
        'data-[state=checked]:h-[18px] data-[state=checked]:w-[18px] data-[state=checked]:translate-x-[20px] data-[state=checked]:bg-on-control'
      )}
    >
      <svg
        viewBox="0 0 12 12"
        className="h-2.5 w-2.5 text-control opacity-0 transition-opacity duration-100 group-data-[state=checked]:opacity-100"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2.5 6.3 5 8.8 9.5 3.5" />
      </svg>
    </SwitchPrimitives.Thumb>
  </SwitchPrimitives.Root>
))
Switch.displayName = 'Switch'
