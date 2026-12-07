import { useEffect, useMemo, useState } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'
import { useModalLayer } from './modal-layer'
import { Icon } from './icon'

export interface CommandItemSpec {
  id: string
  group: string
  label: string
  icon: string
  shortcut?: string
  onSelect: () => void
}

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: CommandItemSpec[]
  placeholder?: string
}

/**
 * Material 3 Command Palette (Radix Dialog + instant local keyboard nav).
 */
export function CommandPalette({
  open,
  onOpenChange,
  items,
  placeholder = 'Type a command or search...',
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)
    )
  }, [items, query])

  useEffect(() => {
    setActiveIndex(0)
  }, [query, open])

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  useModalLayer(open, () => onOpenChange(false))

  const groups = useMemo(() => {
    const map = new Map<string, CommandItemSpec[]>()
    for (const item of filtered) {
      const list = map.get(item.group) ?? []
      list.push(item)
      map.set(item.group, list)
    }
    return Array.from(map.entries())
  }, [filtered])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0))
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault()
      filtered[activeIndex].onSelect()
      onOpenChange(false)
    }
  }

  let runningIdx = -1

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="m3-overlay fixed inset-0 z-50 bg-black/55" />
        <div className="pointer-events-none fixed inset-0 z-50 flex items-start justify-center p-4 pt-[15vh]">
          <DialogPrimitive.Content
            onKeyDown={handleKeyDown}
            aria-describedby={undefined}
            className="m3-dialog pointer-events-auto relative w-[min(92vw,560px)] overflow-hidden rounded-3xl bg-surface-container text-on-surface shadow-2xl ring-1 ring-outline-variant focus:outline-none"
          >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <div className="flex items-center gap-3 border-b border-outline-variant px-4 py-3">
            <Icon name="search" size={19} className="text-on-surface-variant" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              autoFocus
              className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-muted outline-none"
            />
            <kbd className="rounded-md bg-surface-container-high px-1.5 py-0.5 font-mono text-[10.5px] text-on-surface-muted">
              ESC
            </kbd>
          </div>

          <div className="max-h-[340px] overflow-y-auto p-2">
            {groups.length === 0 ? (
              <div className="py-10 text-center text-[13px] text-on-surface-muted">
                No matching commands
              </div>
            ) : (
              groups.map(([groupName, groupItems]) => (
                <div key={groupName} className="mb-2 last:mb-0">
                  <div className="px-3 py-1.5 type-label text-on-surface-muted">
                    {groupName}
                  </div>
                  {groupItems.map((item) => {
                    runningIdx += 1
                    const idx = runningIdx
                    const isActive = idx === activeIndex
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => {
                          item.onSelect()
                          onOpenChange(false)
                        }}
                        className={cn(
                          'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors duration-75',
                          isActive
                            ? 'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container'
                            : 'text-on-surface hover:bg-surface-container-high'
                        )}
                      >
                        <Icon name={item.icon} size={18} />
                        <span className="flex-1">{item.label}</span>
                        {item.shortcut && (
                          <kbd className="rounded-md bg-surface-container-high/80 px-1.5 py-0.5 font-mono text-[11px] text-on-surface-variant">
                            {item.shortcut}
                          </kbd>
                        )}
                      </button>
                    )
                  })}
                </div>
              ))
            )}
          </div>
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
