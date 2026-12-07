import * as React from 'react'
import type { Density, ThemeAccent, ThemeMode } from '@/data/theme'

/**
 * Theme, accent and density for the whole document. The provider applies them
 * to <html> (classes, data attributes, <meta name="theme-color">) and swaps the
 * palette in one frame; where the values live is the caller's choice, e.g.
 * `usePersistentTheme()` for localStorage or a synced user-settings store.
 *
 *   const theme = usePersistentTheme({ prefix: 'my-app' })
 *   <ThemeProvider state={theme.state} actions={theme.actions}>…</ThemeProvider>
 */
export interface ThemeState {
  theme: ThemeMode
  accent: ThemeAccent
  density: Density
}

export interface ThemeActions {
  setTheme: (theme: ThemeMode) => void
  setAccent: (accent: ThemeAccent) => void
  setDensity: (density: Density) => void
}

/** Browser chrome color per theme (matches each theme's --surface-dim). */
const META_COLOR: Record<ThemeMode, string> = {
  dark: '#0e1011',
  hybrid: '#272c2e',
  light: '#e4e6e2',
}

const StateContext = React.createContext<ThemeState | null>(null)
const ActionsContext = React.createContext<ThemeActions | null>(null)

export function ThemeProvider({
  state,
  actions,
  children,
}: {
  state: ThemeState
  actions: ThemeActions
  children: React.ReactNode
}) {
  const { theme, accent, density } = state
  const applied = React.useRef<string | null>(null)

  React.useLayoutEffect(() => {
    const root = document.documentElement
    const palette = `${theme}:${accent}`
    // Changing palette with transitions on would animate every surface for ~100ms;
    // `palette-swap` disables them for exactly the one style recalc of the swap.
    const swapping = applied.current !== null && applied.current !== palette
    applied.current = palette
    if (swapping) root.classList.add('palette-swap')
    root.classList.toggle('dark', theme === 'dark')
    root.classList.toggle('hybrid', theme === 'hybrid')
    root.dataset.accent = accent
    root.dataset.density = density
    if (swapping) {
      void getComputedStyle(root).color
      root.classList.remove('palette-swap')
    }
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = META_COLOR[theme]
  }, [theme, accent, density])

  return (
    <ActionsContext.Provider value={actions}>
      <StateContext.Provider value={state}>{children}</StateContext.Provider>
    </ActionsContext.Provider>
  )
}

export function useTheme(): ThemeState {
  const ctx = React.useContext(StateContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>.')
  return ctx
}

/** Stable across renders; components that only change the theme never re-render on a theme change. */
export function useThemeActions(): ThemeActions {
  const ctx = React.useContext(ActionsContext)
  if (!ctx) throw new Error('useThemeActions must be used inside <ThemeProvider>.')
  return ctx
}

/* -------------------------------------------------------------------------- */
/* localStorage backend                                                        */
/* -------------------------------------------------------------------------- */

const THEMES: readonly ThemeMode[] = ['dark', 'hybrid', 'light']
const ACCENTS: readonly ThemeAccent[] = ['signal', 'cobalt']
const DENSITIES: readonly Density[] = ['comfortable', 'compact']

function read<T extends string>(keys: string[], allowed: readonly T[], fallback: T): T {
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key)
      const match = allowed.find((v) => v === raw)
      if (match) return match
    } catch {
      return fallback
    }
  }
  return fallback
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Private mode / blocked storage: the theme still applies for this session.
  }
}

export interface PersistentThemeOptions {
  /** Keys are `${prefix}:theme`, `${prefix}:accent`, `${prefix}:density`. */
  prefix: string
  /** Older prefixes read when the current one has nothing stored (migrations). */
  legacyPrefixes?: string[]
  defaults?: Partial<ThemeState>
  /** Accents that exist but can't be selected yet; a stored one falls back to the default. */
  unavailableAccents?: readonly ThemeAccent[]
}

export function usePersistentTheme({
  prefix,
  legacyPrefixes = [],
  defaults,
  unavailableAccents = [],
}: PersistentThemeOptions): { state: ThemeState; actions: ThemeActions } {
  const keysFor = (name: string) => [prefix, ...legacyPrefixes].map((p) => `${p}:${name}`)
  const [theme, setTheme] = React.useState(() => read(keysFor('theme'), THEMES, defaults?.theme ?? 'dark'))
  const [accent, setAccent] = React.useState(() => {
    const fallback = defaults?.accent ?? 'signal'
    const stored = read(keysFor('accent'), ACCENTS, fallback)
    return unavailableAccents.includes(stored) ? fallback : stored
  })
  const [density, setDensity] = React.useState(() =>
    read(keysFor('density'), DENSITIES, defaults?.density ?? 'comfortable')
  )

  React.useEffect(() => {
    write(`${prefix}:theme`, theme)
    write(`${prefix}:accent`, accent)
    write(`${prefix}:density`, density)
  }, [prefix, theme, accent, density])

  const state = React.useMemo(() => ({ theme, accent, density }), [theme, accent, density])
  const actions = React.useMemo(() => ({ setTheme, setAccent, setDensity }), [])
  return { state, actions }
}
