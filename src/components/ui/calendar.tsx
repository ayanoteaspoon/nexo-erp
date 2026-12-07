import { DayPicker, type DayPickerProps } from '@daypicker/react'
import '@/styles/calendar.css'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

/**
 * Calendar (DayPicker v10, `@daypicker/react`) in Signal styling. Month changes slide (`animate`). Selected days use the
 * control pair (graphite + yellow on light, yellow + graphite on dark);
 * the inside of a range is a neutral tonal band, never translucent yellow.
 */
export function Calendar({ className, classNames, showOutsideDays = true, animate = true, ...props }: DayPickerProps) {
  return (
    <DayPicker
      animate={animate}
      showOutsideDays={showOutsideDays}
      className={cn('select-none text-on-surface', className)}
      classNames={{
        root: 'relative',
        months: 'flex flex-col gap-4 sm:flex-row sm:gap-6',
        month: 'flex flex-col gap-3',
        month_caption: 'flex h-8 items-center justify-center',
        caption_label: 'text-[13.5px] font-semibold',
        nav: 'absolute inset-x-0 top-0 flex h-8 items-center justify-between',
        button_previous:
          'z-10 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface disabled:opacity-35',
        button_next:
          'z-10 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface disabled:opacity-35',
        month_grid: 'border-collapse',
        weekdays: 'flex',
        weekday: 'w-9 pb-1 text-center type-label text-on-surface-muted',
        week: 'mt-0.5 flex',
        day: 'group relative h-9 w-9 p-0 text-center text-[12.5px]',
        day_button:
          'relative z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full tabular-nums transition-colors duration-100 hover:bg-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink',
        selected:
          '[&>button]:bg-control [&>button]:font-semibold [&>button]:text-on-control [&>button]:hover:bg-control',
        today: '[&>button]:font-bold [&>button]:underline [&>button]:decoration-primary-ink [&>button]:decoration-2 [&>button]:underline-offset-4',
        outside: 'text-on-surface-muted/60',
        disabled: 'pointer-events-none opacity-35',
        range_start:
          'rdp-rs before:absolute before:inset-y-0 before:left-1/2 before:right-0 before:bg-surface-container-highest [&.rdp-re]:before:hidden',
        range_end:
          'rdp-re before:absolute before:inset-y-0 before:left-0 before:right-1/2 before:bg-surface-container-highest [&.rdp-rs]:before:hidden',
        range_middle:
          'bg-surface-container-highest [&>button]:rounded-none [&>button]:bg-transparent! [&>button]:font-medium! [&>button]:text-on-surface! [&>button]:hover:bg-on-surface/10!',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) => (
          <Icon name={orientation === 'left' ? 'chevron_left' : 'chevron_right'} size={18} />
        ),
      }}
      {...props}
    />
  )
}
