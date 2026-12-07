/* Shared by dropdown-menu.tsx and context-menu.tsx so both menus are one surface. */

export const MENU_CONTENT =
  'm3-pop z-50 min-w-[200px] overflow-hidden rounded-2xl bg-surface-floating p-1.5 text-on-surface shadow-xl ring-1 ring-outline-variant'

const MENU_ROW =
  'relative flex cursor-pointer select-none items-center rounded-xl py-(--menu-item-py) text-[13px] outline-none transition-colors duration-75 data-[disabled]:pointer-events-none data-[disabled]:opacity-45'

export const MENU_ITEM = `${MENU_ROW} gap-2.5 px-3`
export const MENU_ITEM_DEFAULT = 'text-on-surface focus:bg-surface-container-highest data-[state=open]:bg-surface-container-highest'
export const MENU_ITEM_DESTRUCTIVE = 'text-danger focus:bg-danger-container focus:text-on-danger-container'
export const MENU_CHECK_ITEM = `${MENU_ROW} pl-8 pr-3 text-on-surface focus:bg-surface-container-highest`
export const MENU_CHECK_SLOT = 'absolute left-2.5 flex h-4 w-4 items-center justify-center'
export const MENU_LABEL = 'px-3 py-1.5 type-label text-on-surface-muted'
export const MENU_SEPARATOR = 'my-1 h-px bg-outline-variant'
export const MENU_SHORTCUT = 'ml-auto font-mono text-[11px] text-on-surface-muted'
