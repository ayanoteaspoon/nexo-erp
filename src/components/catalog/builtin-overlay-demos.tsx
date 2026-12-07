import { useState } from 'react'
import { THEME_ICONS, THEME_LABELS, nextThemeMode } from '@/data/theme'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/ui/icon'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip } from '@/components/ui/tooltip'
import { Alert } from '@/components/ui/alert'
import { useCatalogDemoActions, useCatalogDemoState } from '@/components/catalog/demo-context'

export function DialogSheetDemo() {
  const { theme, selectVal } = useCatalogDemoState()
  const { onNotify, onToggleTheme, setSelectVal } = useCatalogDemoActions()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<'general' | 'appearance' | 'models' | 'shortcuts'>(
    'general'
  )
  const [autoSave, setAutoSave] = useState(true)
  const [compactDensity, setCompactDensity] = useState(true)
  const [streamTokens, setStreamTokens] = useState(true)
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogTrigger asChild>
          <Button variant="filled">
            <Icon name="settings" size={17} />
            Open Settings Modal
          </Button>
        </DialogTrigger>
        <DialogContent className="w-[min(94vw,680px)] gap-0 overflow-hidden p-0">
          <div className="grid min-h-[380px] grid-cols-1 sm:grid-cols-[195px_1fr]">
            <div className="flex flex-col gap-1 border-b border-outline-variant bg-surface-dim/70 p-3.5 sm:border-b-0 sm:border-r">
              <div className="mb-2 px-2.5 pt-1 text-[14px] font-medium text-on-surface">
                Settings
              </div>
              {(
                [
                  { id: 'general', label: 'General', icon: 'tune' },
                  { id: 'appearance', label: 'Appearance', icon: 'palette' },
                  { id: 'models', label: 'Model defaults', icon: 'auto_awesome' },
                  { id: 'shortcuts', label: 'Shortcuts', icon: 'keyboard' },
                ] as const
              ).map((item) => {
                const active = settingsTab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSettingsTab(item.id)}
                    className={cn(
                      'flex h-9 cursor-pointer items-center gap-2.5 rounded-full px-3 text-[13px] font-medium transition-colors duration-100',
                      active
                        ? 'bg-nav-active text-on-nav-active'
                        : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                    )}
                  >
                    <Icon
                      name={item.icon}
                      size={17}
                      filled={active}
                      className={active ? 'text-nav-active-icon' : undefined}
                    />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="flex flex-col p-6">
              <DialogHeader className="mb-4">
                <DialogTitle className="capitalize">{settingsTab}</DialogTitle>
                <DialogDescription>
                  Changes apply immediately with zero page reload.
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 space-y-3">
                {settingsTab === 'general' && (
                  <>
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-dialog-card p-3.5 ring-1 ring-outline-variant/60">
                      <div>
                        <div className="text-[13.5px] font-medium">Auto-save prompts</div>
                        <div className="text-xs text-on-surface-variant">
                          Persist edits locally on every turn
                        </div>
                      </div>
                      <Switch checked={autoSave} onCheckedChange={setAutoSave} />
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-dialog-card p-3.5 ring-1 ring-outline-variant/60">
                      <div>
                        <div className="text-[13.5px] font-medium">Stream token output</div>
                        <div className="text-xs text-on-surface-variant">
                          Render chunks incrementally as they arrive
                        </div>
                      </div>
                      <Switch checked={streamTokens} onCheckedChange={setStreamTokens} />
                    </div>
                  </>
                )}

                {settingsTab === 'appearance' && (
                  <>
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-dialog-card p-3.5 ring-1 ring-outline-variant/60">
                      <div>
                        <div className="text-[13.5px] font-medium">Color theme</div>
                        <div className="text-xs text-on-surface-variant">
                          Active: APDS {THEME_LABELS[theme]}
                        </div>
                      </div>
                      <Button variant="tonal" size="sm" onClick={onToggleTheme}>
                        <Icon name={THEME_ICONS[nextThemeMode(theme)]} size={15} />
                        {THEME_LABELS[nextThemeMode(theme)]}
                      </Button>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-dialog-card p-3.5 ring-1 ring-outline-variant/60">
                      <div>
                        <div className="text-[13.5px] font-medium">Compact density</div>
                        <div className="text-xs text-on-surface-variant">
                          Tighter controls for desktop workbenches
                        </div>
                      </div>
                      <Switch checked={compactDensity} onCheckedChange={setCompactDensity} />
                    </div>
                  </>
                )}

                {settingsTab === 'models' && (
                  <div className="space-y-3 rounded-2xl bg-surface-dialog-card p-4 ring-1 ring-outline-variant/60">
                    <div className="text-xs font-medium text-on-surface-variant">
                      Default playground model
                    </div>
                    <Select value={selectVal} onValueChange={setSelectVal}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gemini-2.5-pro">Gemini 2.5 Pro</SelectItem>
                        <SelectItem value="gemini-2.5-flash">Gemini 2.5 Flash</SelectItem>
                        <SelectItem value="gemini-2.5-flash-lite">Gemini 2.5 Flash-Lite</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {settingsTab === 'shortcuts' && (
                  <div className="space-y-2 text-[13px]">
                    {[
                      ['Run prompt', 'Ctrl + Enter'],
                      ['Command palette', 'Ctrl + K'],
                      ['Toggle theme', 'Alt + T'],
                    ].map(([label, keys]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between rounded-xl bg-surface-dialog-card px-3.5 py-2.5 ring-1 ring-outline-variant/60"
                      >
                        <span>{label}</span>
                        <kbd className="rounded-md bg-surface-dialog px-2 py-0.5 font-mono text-[11px] text-on-surface-variant ring-1 ring-outline-variant/60">
                          {keys}
                        </kbd>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setSettingsOpen(false)}>
                  Close
                </Button>
                <Button
                  variant="filled"
                  onClick={() => {
                    setSettingsOpen(false)
                    onNotify({
                      title: 'Settings saved',
                      description: 'Your workbench preferences were updated.',
                      variant: 'success',
                    })
                  }}
                >
                  Save changes
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="tonal">
            <Icon name="side_navigation" size={17} />
            Right Sheet
          </Button>
        </SheetTrigger>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Inspector Drawer</SheetTitle>
            <SheetDescription>
              Slides smoothly from the right edge with an M3 decelerate curve.
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            <Alert variant="info" title="Zero layout shift">
              Sheets render in a Radix Portal with focus trapping and Escape-key dismissal.
            </Alert>
            <div className="space-y-2">
              <label className="text-xs font-medium text-on-surface-variant">Endpoint alias</label>
              <Input defaultValue="prod-gemini-edge" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-on-surface-variant">Notes</label>
              <Textarea rows={3} placeholder="Add release notes..." />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-outline-variant p-4">
            <Button
              variant="filled"
              onClick={() =>
                onNotify({
                  title: 'Drawer action applied',
                  variant: 'success',
                })
              }
            >
              Apply
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="surface">
            <Icon name="menu_open" size={17} />
            Left Drawer
          </Button>
        </SheetTrigger>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>Workspace Navigation</SheetTitle>
            <SheetDescription>Mobile-ready M3 navigation drawer.</SheetDescription>
          </SheetHeader>
          <div className="space-y-1 p-4">
            {['Prompts', 'Datasets', 'Evaluations', 'Fine-tuning', 'Quota'].map((name) => (
              <button
                key={name}
                type="button"
                className="flex h-10 w-full cursor-pointer items-center gap-3 rounded-full px-4 text-[13.5px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
              >
                <Icon name="folder_open" size={18} />
                <span>{name}</span>
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

export function PopoverDropdownCommandDemo() {
  const { tempVal } = useCatalogDemoState()
  const { onNotify, onOpenCommand, setTempVal } = useCatalogDemoActions()
  const [dropdownChecks, setDropdownChecks] = useState({ tokens: true, stream: true, wrap: false })
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="surface">
            <Icon name="tune" size={16} />
            Popover
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="space-y-3">
          <div>
            <div className="text-[13.5px] font-medium">Quick sampling</div>
            <div className="text-xs text-on-surface-variant">
              Adjust parameters without leaving the prompt.
            </div>
          </div>
          <Slider min={0} max={2} step={0.1} value={tempVal} onValueChange={setTempVal} />
          <div className="flex justify-between text-xs text-on-surface-variant">
            <span>Deterministic</span>
            <span className="font-mono text-on-surface">{tempVal[0].toFixed(1)}</span>
            <span>Creative</span>
          </div>
        </PopoverContent>
      </Popover>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="tonal">
            <span>Dropdown Menu</span>
            <Icon name="expand_more" size={16} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Prompt actions</DropdownMenuLabel>
          <DropdownMenuItem
            onSelect={() => onNotify({ title: 'Duplicated prompt', variant: 'success' })}
          >
            <Icon name="content_copy" size={16} />
            Duplicate
            <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => onNotify({ title: 'Exported JSON payload' })}
          >
            <Icon name="download" size={16} />
            Export JSON
            <DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Display</DropdownMenuLabel>
          <DropdownMenuCheckboxItem
            checked={dropdownChecks.tokens}
            onCheckedChange={(v) => setDropdownChecks((s) => ({ ...s, tokens: Boolean(v) }))}
          >
            Show token counts
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem
            checked={dropdownChecks.wrap}
            onCheckedChange={(v) => setDropdownChecks((s) => ({ ...s, wrap: Boolean(v) }))}
          >
            Word wrap code
          </DropdownMenuCheckboxItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            destructive
            onSelect={() =>
              onNotify({
                title: 'Prompt moved to trash',
                variant: 'danger',
                actionLabel: 'Undo',
                onAction: () => onNotify({ title: 'Restored prompt', variant: 'success' }),
              })
            }
          >
            <Icon name="delete" size={16} />
            Delete prompt
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Button variant="outlined" onClick={onOpenCommand}>
        <Icon name="search" size={16} />
        Command Palette
        <kbd className="ml-1 rounded-md bg-surface-container-high px-1.5 py-0.5 font-mono text-[10.5px] text-on-surface-muted">
          Ctrl+K
        </kbd>
      </Button>

      <Tooltip content="Material 3 plain tooltip (150ms pop)" side="top">
        <Button variant="ghost" size="icon" aria-label="Tooltip demo">
          <Icon name="help_outline" size={18} />
        </Button>
      </Tooltip>
    </div>
  )
}
