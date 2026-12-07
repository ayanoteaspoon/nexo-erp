import * as React from 'react'
import * as SliderPrimitive from '@radix-ui/react-slider'
import { cn } from '@/lib/utils'

/**
 * Material 3 Slider (Radix Slider primitive).
 * 4px tonal track, active primary fill, circular thumb with M3 hover halo.
 */
export const Slider = React.forwardRef<
  React.ComponentRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, value, defaultValue, ...props }, ref) => {
  const thumbCount = Math.max(1, (value ?? defaultValue ?? [0]).length)
  return (
    <SliderPrimitive.Root
      ref={ref}
      value={value}
      defaultValue={defaultValue}
      className={cn(
        'relative flex w-full touch-none select-none items-center py-1.5 cursor-pointer',
        className
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-surface-container-highest">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-control" />
      </SliderPrimitive.Track>
      {Array.from({ length: thumbCount }).map((_, idx) => (
        <SliderPrimitive.Thumb
          key={idx}
          className="block h-3.5 w-3.5 rounded-full bg-control shadow-sm ring-2 ring-surface transition-[transform,box-shadow] duration-100 hover:ring-[6px] hover:ring-on-surface/15 focus-visible:outline-none focus-visible:ring-[8px] focus-visible:ring-on-surface/15 active:scale-110 disabled:pointer-events-none disabled:opacity-50 disabled:grayscale"
        />
      ))}
    </SliderPrimitive.Root>
  )
})
Slider.displayName = 'Slider'
