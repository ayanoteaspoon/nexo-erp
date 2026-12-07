import * as React from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import { Command } from 'cmdk'
import { cn } from '@/lib/utils'
import { Icon } from './icon'
import { useFieldControl } from './field'
import { usePresence } from './chip'

export interface ComboboxOption {
  value: string
  label: string
  description?: string
  icon?: string
  group?: string
  disabled?: boolean
  /** Extra search terms (SKU, aliases…). */
  keywords?: string[]
}

interface BaseProps {
  options: ComboboxOption[]
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  disabled?: boolean
  className?: string
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
}

interface SingleProps extends BaseProps {
  multiple?: false
  value: string | null
  onValueChange: (value: string | null) => void
}

interface MultiProps extends BaseProps {
  multiple: true
  value: string[]
  onValueChange: (value: string[]) => void
  /** Chips shown in the trigger before collapsing into "+N". */
  maxChips?: number
}

export type ComboboxProps = SingleProps | MultiProps

/**
 * Searchable select (cmdk in a Radix popover). Single mode closes on pick
 * and toggles off when the current value is picked again; multi mode stays
 * open, shows chips, and Backspace in an empty search removes the last chip.
 */
export const Combobox = React.forwardRef<HTMLButtonElement, ComboboxProps>(function Combobox(props, ref) {
  const { options, placeholder = 'Select…', searchPlaceholder = 'Search…', emptyText = 'No matches.', disabled, className } = props
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState('')
  const { invalid, ...aria } = useFieldControl({
    id: props.id,
    'aria-describedby': props['aria-describedby'],
  })

  const byValue = React.useMemo(() => new Map(options.map((o) => [o.value, o])), [options])
  const selected = props.multiple ? props.value : props.value ? [props.value] : []
  const isSelected = (v: string) => selected.includes(v)

  const groups = React.useMemo(() => {
    const map = new Map<string, ComboboxOption[]>()
    for (const o of options) {
      const key = o.group ?? ''
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(o)
    }
    return [...map.entries()]
  }, [options])

  const pick = (value: string) => {
    if (props.multiple) {
      props.onValueChange(isSelected(value) ? props.value.filter((v) => v !== value) : [...props.value, value])
      setSearch('')
    } else {
      props.onValueChange(props.value === value ? null : value)
      setOpen(false)
    }
  }

  const removeChip = (value: string) => {
    if (props.multiple) props.onValueChange(props.value.filter((v) => v !== value))
  }

  const maxChips = props.multiple ? (props.maxChips ?? 2) : 0
  const single = !props.multiple && props.value ? byValue.get(props.value) : undefined
  const shownChips = React.useMemo(() => selected.slice(0, maxChips), [selected.join('|'), maxChips]) // eslint-disable-line react-hooks/exhaustive-deps
  const chipEntries = usePresence(shownChips, (v) => v)

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setSearch('')
      }}
    >
      <PopoverPrimitive.Trigger asChild disabled={disabled}>
        <button
          ref={ref}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={props['aria-label']}
          {...aria}
          className={cn(
            'flex min-h-(--control-h) w-full cursor-pointer items-center gap-2 rounded-xl bg-field inset-ring inset-ring-field-edge px-3 py-1 text-left text-[13.5px] text-on-surface transition-[box-shadow,background-color] duration-100 outline-none',
            'hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-primary-ink focus-visible:inset-ring-0',
            open && 'ring-2 ring-primary-ink',
            invalid && 'ring-[1.5px] ring-danger',
            'disabled:cursor-not-allowed disabled:opacity-45 disabled:grayscale',
            className
          )}
        >
          <span className="flex min-w-0 flex-1 flex-nowrap items-center overflow-hidden">
            {selected.length === 0 && <span className="truncate text-on-surface-muted">{placeholder}</span>}
            {single && (
              <span className="flex min-w-0 items-center gap-2">
                {single.icon && <Icon name={single.icon} size={16} className="text-on-surface-variant" />}
                <span className="truncate">{single.label}</span>
              </span>
            )}
            {props.multiple &&
              chipEntries.map(({ key: v, state }, i, shown) => (
                <span
                  key={v}
                  data-state={state}
                  // Only the last visible chip may truncate, so short labels stay readable.
                  className={cn(
                    'chip inline-flex max-w-[11rem] items-center gap-1 rounded-full bg-surface-container-highest py-0.5 pl-2.5 pr-1 text-[12px] font-medium',
                    i === shown.length - 1 ? 'min-w-0 shrink' : 'shrink-0'
                  )}
                >
                  <span className="truncate">{byValue.get(v)?.label ?? v}</span>
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label={`Remove ${byValue.get(v)?.label ?? v}`}
                    onPointerDown={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      removeChip(v)
                    }}
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full text-on-surface-variant hover:bg-on-surface/10 hover:text-on-surface"
                  >
                    <Icon name="close" size={12} />
                  </span>
                </span>
              ))}
            {props.multiple && selected.length > maxChips && (
              <span className="shrink-0 rounded-full bg-surface-container-highest px-2 py-0.5 text-[12px] font-medium tabular-nums text-on-surface-variant">
                +{selected.length - maxChips}
              </span>
            )}
          </span>
          <Icon
            name="unfold_more"
            size={18}
            className="shrink-0 text-on-surface-variant"
          />
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          className="m3-pop z-50 w-(--radix-popover-trigger-width) min-w-[14rem] overflow-hidden rounded-2xl bg-surface-floating text-on-surface shadow-xl ring-1 ring-outline-variant outline-none"
        >
          <Command loop>
            <div className="flex items-center gap-2 border-b border-outline-variant px-3">
              <Icon name="search" size={17} className="text-on-surface-muted" />
              <Command.Input
                value={search}
                onValueChange={setSearch}
                placeholder={searchPlaceholder}
                onKeyDown={(e) => {
                  if (props.multiple && e.key === 'Backspace' && !search && props.value.length) {
                    removeChip(props.value[props.value.length - 1])
                  }
                }}
                className="h-10 w-full bg-transparent text-[13px] text-on-surface placeholder:text-on-surface-muted outline-none"
              />
            </div>
            <Command.List className="max-h-72 overflow-y-auto p-1.5">
              <Command.Empty className="px-3 py-6 text-center text-[12.5px] text-on-surface-muted">{emptyText}</Command.Empty>
              {groups.map(([group, items]) => (
                <Command.Group
                  key={group || '_'}
                  heading={group || undefined}
                  className="[&_[cmdk-group-heading]]:type-label [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-on-surface-muted"
                >
                  {items.map((o) => {
                    const on = isSelected(o.value)
                    return (
                      <Command.Item
                        key={o.value}
                        value={o.value}
                        keywords={[o.label, ...(o.keywords ?? [])]}
                        disabled={o.disabled}
                        onSelect={() => pick(o.value)}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-(--menu-item-py) text-[13px] outline-none data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-45 data-[selected=true]:bg-surface-container-highest"
                      >
                        {props.multiple ? (
                          <span
                            aria-hidden="true"
                            className={cn(
                              'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border-2',
                              on ? 'border-control bg-control text-on-control' : 'border-outline'
                            )}
                          >
                            {on && <Icon name="check" size={12} />}
                          </span>
                        ) : (
                          o.icon && <Icon name={o.icon} size={17} className="text-on-surface-variant" />
                        )}
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate">{o.label}</span>
                          {o.description && <span className="truncate text-[11.5px] text-on-surface-muted">{o.description}</span>}
                        </span>
                        {!props.multiple && on && <Icon name="check" size={16} className="text-primary-ink" />}
                      </Command.Item>
                    )
                  })}
                </Command.Group>
              ))}
            </Command.List>
          </Command>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
})
