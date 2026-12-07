import * as React from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { cn } from '@/lib/utils'

export const RadioGroup = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Root
    ref={ref}
    className={cn('grid gap-2.5', className)}
    {...props}
  />
))
RadioGroup.displayName = 'RadioGroup'

/**
 * Material 3 Radio Button (Radix RadioGroup primitive).
 * Uses concentric SVG circles at exact (10, 10) so the inner dot is
 * mathematically centered at every browser zoom and Windows DPI scale.
 */
export const RadioGroupItem = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Item
    ref={ref}
    className={cn(
      'group relative inline-flex h-[18px] w-[18px] shrink-0 cursor-pointer items-center justify-center rounded-full p-0 text-outline transition-all duration-100 hover:ring-[6px] hover:ring-on-surface/10 focus-visible:outline-none focus-visible:ring-[6px] focus-visible:ring-primary-ink disabled:cursor-not-allowed disabled:opacity-45 disabled:grayscale data-[state=checked]:text-control',
      className
    )}
    {...props}
  >
    <svg viewBox="0 0 20 20" className="block h-full w-full" aria-hidden="true">
      <circle
        cx="10"
        cy="10"
        r="8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle
        cx="10"
        cy="10"
        r="4.5"
        fill="currentColor"
        style={{ transformOrigin: '10px 10px' }}
        className="scale-0 opacity-0 transition-[transform,opacity] duration-120 ease-out group-data-[state=checked]:scale-100 group-data-[state=checked]:opacity-100"
      />
    </svg>
    <RadioGroupPrimitive.Indicator className="sr-only" />
  </RadioGroupPrimitive.Item>
))
RadioGroupItem.displayName = 'RadioGroupItem'
