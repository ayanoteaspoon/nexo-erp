import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Tooltip } from '@/components/ui/tooltip'
import { ProfileAvatar } from '@/components/ProfileAvatar'
import { cn } from '@/lib/utils'
import { PROFILE } from '@/data/profile'
import {
  ARCHIVED_ACCENTS,
  THEME_OPTIONS,
  type Density,
  type ThemeAccent,
  type ThemeMode,
} from '@/data/theme'

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  theme: ThemeMode
  accent: ThemeAccent
  onSelectTheme: (mode: ThemeMode, accent: ThemeAccent) => void
  density: Density
  onDensityChange: (density: Density) => void
  onOpenApiKeys: () => void
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="type-label px-1 text-on-surface-muted">{label}</h3>
      <div className="flex flex-col gap-1 rounded-2xl bg-surface-dialog-card p-2 ring-1 ring-outline-variant/60">{children}</div>
    </section>
  )
}

/** 3-state theme switch: Dark · Hybrid (dark chrome + stone canvas) · Light. */
export function ThemeSwitch({
  mode,
  accent,
  onSelect,
}: {
  mode: ThemeMode
  accent: ThemeAccent
  onSelect: (mode: ThemeMode, accent: ThemeAccent) => void
}) {
  return (
    <div className="mb-1 flex items-center justify-between gap-2 px-3.5 py-1">
      <span className="type-label text-on-surface-muted">Theme</span>
      <div role="radiogroup" aria-label="Theme" className="flex items-center rounded-full bg-surface-dialog p-0.5 ring-1 ring-outline-variant/60">
        {THEME_OPTIONS.map((opt) => {
          const archived = ARCHIVED_ACCENTS.includes(opt.accent)
          const selected = opt.mode === mode && opt.accent === accent
          return (
            <button
              key={`${opt.mode}-${opt.accent}`}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-disabled={archived}
              onClick={() => !archived && onSelect(opt.mode, opt.accent)}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium transition-colors duration-100',
                archived ? 'cursor-not-allowed opacity-35' : 'cursor-pointer',
                selected
                  ? 'bg-surface-floating text-on-surface shadow-xs'
                  : 'text-on-surface-muted hover:text-on-surface'
              )}
            >
              <span
                aria-hidden="true"
                className="relative h-3.5 w-3.5 shrink-0 overflow-hidden rounded-[4px] ring-1 ring-outline/80"
                style={{ background: opt.preview.surface }}
              >
                {opt.preview.chrome && (
                  <span
                    className="absolute inset-y-0 left-0 w-[42%]"
                    style={{ background: opt.preview.chrome }}
                  />
                )}
                <span
                  className="absolute bottom-0 right-0 h-2 w-2"
                  style={{ background: opt.preview.accent, clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                />
              </span>
              <span>{opt.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Comfortable ⇄ compact: resizes controls and table rows app-wide. */
export function DensitySwitch({ density, onChange }: { density: Density; onChange: (d: Density) => void }) {
  return (
    <div className="mb-1 flex items-center justify-between gap-2 px-3.5 py-1">
      <span className="type-label text-on-surface-muted">Density</span>
      <div role="radiogroup" aria-label="Density" className="flex rounded-full bg-surface-dialog p-0.5 ring-1 ring-outline-variant/60">
        {(
          [
            ['comfortable', 'density_medium', 'Comfortable'],
            ['compact', 'density_small', 'Compact'],
          ] as const
        ).map(([value, icon, label]) => (
          <Tooltip key={value} content={label}>
            <button
              type="button"
              role="radio"
              aria-checked={density === value}
              aria-label={label}
              onClick={() => onChange(value)}
              className={cn(
                'inline-flex h-6 w-8 cursor-pointer items-center justify-center rounded-full transition-colors duration-100',
                density === value ? 'bg-surface-floating text-on-surface shadow-xs' : 'text-on-surface-muted hover:text-on-surface'
              )}
            >
              <Icon name={icon} size={15} />
            </button>
          </Tooltip>
        ))}
      </div>
    </div>
  )
}

/** The single home for appearance and account settings. */
export function SettingsDialog({
  open,
  onOpenChange,
  theme,
  accent,
  onSelectTheme,
  density,
  onDensityChange,
  onOpenApiKeys,
}: SettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(92vw,460px)] gap-5">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>Appearance and account. Saved in this browser.</DialogDescription>
        </DialogHeader>

        <Section label="Account">
          <div className="flex items-center gap-3 px-1.5 py-1">
            <ProfileAvatar size={44} className="ring-surface-container-high" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-[14px] font-semibold text-on-surface">{PROFILE.name}</span>
              <span className="truncate text-[12px] text-on-surface-muted">{PROFILE.role}</span>
            </span>
          </div>
        </Section>

        <Section label="Appearance">
          <ThemeSwitch mode={theme} accent={accent} onSelect={onSelectTheme} />
          <DensitySwitch density={density} onChange={onDensityChange} />
        </Section>

        <Section label="Developer">
          <div className="flex flex-wrap gap-2 p-1">
            <Button variant="surface" onClick={onOpenApiKeys}>
              <Icon name="key" size={16} />
              API key
            </Button>
            <Button variant="surface" asChild>
              <a href="https://github.com/AyanoT1/protocol-apds" target="_blank" rel="noreferrer">
                <Icon name="code" size={16} />
                GitHub repo
              </a>
            </Button>
          </div>
        </Section>
      </DialogContent>
    </Dialog>
  )
}
