import { memo, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/ui/icon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import type { ToastItem } from '@/components/ui/toast'
import { CATALOG_SUBNAV, UI_COMPONENT_COUNT, type CatalogCategory } from '@/data/navigation'
import { THEME_LABELS, type ThemeMode } from '@/data/theme'
import { BUILTIN_ITEMS } from '@/components/catalog/builtin-items'
import { TIER1_ITEMS, type CatalogItem, type CatalogItemContext } from '@/components/catalog/tier1-items'
import { EVERYDAY_ITEMS } from '@/components/catalog/everyday-items'
import { CatalogDemoProvider } from '@/components/catalog/demo-context'
import { resetDeferredMounts, useViewportWindow } from '@/components/catalog/deferred-mount'
import { SidebarTrigger } from '@/components/patterns/sidebar'
import { Page } from '@/components/patterns/page'

type Category = CatalogCategory

const CATEGORIES: Category[] = CATALOG_SUBNAV.map((c) => c.id)

const TOKEN_SWATCHES = [
  { token: '--surface-dim', label: 'Canvas', bg: 'bg-surface-dim' },
  { token: '--surface', label: 'Surface', bg: 'bg-surface' },
  { token: '--surface-container', label: 'Container', bg: 'bg-surface-container' },
  { token: '--surface-container-high', label: 'Raised', bg: 'bg-surface-container-high' },
  { token: '--primary', label: 'Signal', bg: 'bg-primary' },
  { token: '--primary-ink', label: 'Ink', bg: 'bg-primary-ink' },
  { token: '--nav-active-bg', label: 'Graphite', bg: 'bg-nav-active' },
  { token: '--signal-cyan', label: 'Stripe', bg: 'signal-stripe' },
  { token: '--tertiary', label: 'Success', bg: 'bg-tertiary' },
  { token: '--warning', label: 'Warning', bg: 'bg-warning' },
  { token: '--danger', label: 'Danger', bg: 'bg-danger' },
]

const ALL_ITEMS: CatalogItem[] = [...BUILTIN_ITEMS, ...TIER1_ITEMS, ...EVERYDAY_ITEMS]

let codesPromise: Promise<Record<string, string>> | null = null
function loadCatalogCodes(): Promise<Record<string, string>> {
  return (codesPromise ??= import('@/components/catalog/catalog-codes').then((m) => m.CATALOG_CODES))
}

function CodeDrawer({ itemId }: { itemId: string }) {
  const [code, setCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let active = true
    void loadCatalogCodes().then((map) => {
      if (active) setCode(map[itemId] ?? '')
    })
    return () => {
      active = false
    }
  }, [itemId])

  const handleCopy = async () => {
    if (!code) return
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Ignore clipboard error
    }
  }

  return (
    <div className="mt-3 overflow-hidden rounded-2xl bg-code-bg ring-1 ring-outline-variant">
      <div className="flex items-center justify-between bg-code-header px-3.5 py-1.5 text-[11px] text-on-surface-variant">
        <span className="font-mono">TSX</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 font-medium hover:bg-surface-container-high hover:text-on-surface"
        >
          <Icon name={copied ? 'check' : 'content_copy'} size={13} />
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[12px] leading-[1.6] text-on-surface">
        <code>{code ?? 'Loading…'}</code>
      </pre>
    </div>
  )
}

/**
 * Memoized on (item, ctx), both stable. Above-the-fold cards mount synchronously
 * on first paint; remaining cards warm in idle slices (or immediately on scroll
 * approach) and stay mounted so fast scrolling never shows skeletons or jumps.
 */
const CatalogCard = memo(function CatalogCard({ item, ctx }: { item: CatalogItem; ctx: CatalogItemContext }) {
  const { id, title, file, description, wide = false } = item
  const sectionRef = useRef<HTMLElement | null>(null)
  const { active, minHeight } = useViewportWindow(sectionRef, id, wide ? 340 : 280)
  const [showCode, setShowCode] = useState(false)

  if (!active) {
    return (
      <section
        ref={sectionRef}
        style={{ minHeight }}
        className={cn(
          'catalog-card flex flex-col rounded-3xl bg-surface-container p-5 ring-1 ring-outline-variant/70',
          wide && 'catalog-card-wide lg:col-span-2'
        )}
      >
        <h2 className="text-[15px] font-medium tracking-[-0.01em] text-on-surface">{title}</h2>
      </section>
    )
  }

  return (
    <section
      ref={sectionRef}
      className={cn(
        'catalog-card flex flex-col rounded-3xl bg-surface-container p-5 ring-1 ring-outline-variant/70 transition-colors duration-100',
        wide && 'catalog-card-wide lg:col-span-2'
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-medium tracking-[-0.01em] text-on-surface">{title}</h2>
            <span className="rounded-full bg-surface-container-high px-2.5 py-0.5 font-mono text-[11px] text-on-surface-variant">
              {file}
            </span>
          </div>
          <p className="mt-0.5 text-[12.5px] text-on-surface-variant">{description}</p>
        </div>

        <Button
          variant={showCode ? 'tonal' : 'ghost'}
          size="sm"
          onClick={() => setShowCode((s) => !s)}
          className="shrink-0"
        >
          <Icon name="code" size={15} />
          <span>{showCode ? 'Hide' : 'Code'}</span>
        </Button>
      </div>

      <div className="flex-1 rounded-2xl bg-surface-container-low p-4 ring-1 ring-outline-variant/80">
        <Suspense fallback={<div style={{ minHeight: 160 }} />}>{item.render(ctx)}</Suspense>
      </div>

      {showCode && <CodeDrawer itemId={id} />}
    </section>
  )
})

interface ComponentCatalogViewProps {
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenCommand: () => void
  onNotify: (toast: Omit<ToastItem, 'id'>) => void
  category: Category
  onCategoryChange: (category: Category) => void
}

export const ComponentCatalogView = memo(function ComponentCatalogView({
  theme,
  onToggleTheme,
  onOpenCommand,
  onNotify,
  category,
  onCategoryChange: setCategory,
}: ComponentCatalogViewProps) {
  const [search, setSearch] = useState('')

  useEffect(() => () => resetDeferredMounts(), [])

  const ctx = useMemo<CatalogItemContext>(() => ({ notify: onNotify }), [onNotify])
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return ALL_ITEMS.filter((item) => {
      const matchesCat = category === 'All' || item.category === category
      const matchesQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.keywords.includes(q) ||
        item.file.toLowerCase().includes(q)
      return matchesCat && matchesQ
    })
  }, [category, search])

  return (
    <CatalogDemoProvider theme={theme} onNotify={onNotify} onOpenCommand={onOpenCommand} onToggleTheme={onToggleTheme}>
      <div className="flex h-full min-h-0 flex-col">
        {/* Top Sticky Header */}
        <Page.Header>
          <Page.Leading>
            <SidebarTrigger />
            <Page.Title>UI Catalog</Page.Title>
            <Badge variant="surface">{UI_COMPONENT_COUNT} primitives</Badge>
          </Page.Leading>

          <Page.Actions>
            <Button variant="surface" size="sm" onClick={onOpenCommand}>
              <Icon name="search" size={15} />
              <span className="hidden sm:inline">Quick jump</span>
              <kbd className="rounded-md bg-surface-container px-1.5 py-0.5 font-mono text-[10px] text-on-surface-muted">
                Ctrl+K
              </kbd>
            </Button>
          </Page.Actions>
        </Page.Header>

        {/* Scrollable Catalog Content */}
        <Page.Body data-deferred-root className="flex-1 overflow-y-auto py-6">
          <Page.Center className="max-w-6xl space-y-6">
            {/* Intro + Filter Bar */}
            <div className="topo-fade -mx-5 -mt-6 flex flex-col gap-4 px-5 pb-1 pt-6 [--topo-size:760px] md:flex-row md:items-end md:justify-between">
              <div className="relative pl-4">
                <span aria-hidden="true" className="signal-stripe-v absolute inset-y-1 left-0 w-[3px]" />
                <span className="mb-1 inline-block bg-on-surface px-1.5 py-px type-label text-surface">
                  All-Purpose Design System
                </span>
                <h1 className="type-display text-[26px] text-on-surface">
                  Protocol APDS
                </h1>
                <p className="mt-1 text-[13.5px] text-on-surface-variant">
                  Every Radix / shadcn-pattern primitive powering this workbench—high-voltage yellow
                  actions on graphite &amp; ceramic surfaces, terrain contours, and compositor-driven motion.
                </p>
              </div>

              <div className="w-full md:w-72">
                <Input
                  leadingIcon="search"
                  pill
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter components..."
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    'h-8 cursor-pointer rounded-full px-3.5 text-xs font-medium transition-colors duration-100',
                    category === cat
                      ? 'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container'
                      : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Interactive Design Token Strip */}
            {category === 'All' && !search.trim() && (
              <div className="rounded-3xl bg-surface-container p-4">
                <div className="mb-2.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-on-surface">
                    Active APDS Tokens ({THEME_LABELS[theme]})
                  </span>
                  <span className="text-on-surface-muted">Click any swatch to copy CSS variable</span>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-11">
                  {TOKEN_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.token}
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(`var(${swatch.token})`)
                        } catch {
                          // Ignore clipboard errors
                        }
                        onNotify({
                          title: `Copied var(${swatch.token})`,
                          variant: 'success',
                        })
                      }}
                      className="group flex cursor-pointer flex-col gap-1.5 rounded-xl bg-surface p-2 text-left ring-1 ring-outline-variant transition-transform duration-100 hover:-translate-y-0.5"
                    >
                      <span
                        className={cn(
                          'h-7 w-full rounded-lg ring-1 ring-outline-variant/80',
                          swatch.bg
                        )}
                      />
                      <span className="truncate text-[11px] font-medium text-on-surface">
                        {swatch.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Component Grid */}
            {filteredItems.length === 0 ? (
              <div className="rounded-3xl bg-surface-container py-16 text-center text-[13.5px] text-on-surface-variant">
                No components match &ldquo;{search}&rdquo;.
              </div>
            ) : (
              <Page.Stagger className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {filteredItems.map((item) => (
                  <CatalogCard key={item.id} item={item} ctx={ctx} />
                ))}
              </Page.Stagger>
            )}
          </Page.Center>
        </Page.Body>
      </div>
    </CatalogDemoProvider>
  )
})
