export type ThemeMode = 'dark' | 'hybrid' | 'light'
export type ThemeAccent = 'signal' | 'cobalt'
export type Density = 'comfortable' | 'compact'

export const THEME_MODES: readonly ThemeMode[] = ['dark', 'hybrid', 'light']

export const THEME_LABELS: Record<ThemeMode, string> = {
  dark: 'Dark',
  hybrid: 'Hybrid',
  light: 'Light',
}

export const THEME_ICONS: Record<ThemeMode, string> = {
  dark: 'dark_mode',
  hybrid: 'contrast',
  light: 'light_mode',
}

export function nextThemeMode(mode: ThemeMode): ThemeMode {
  const i = THEME_MODES.indexOf(mode)
  return THEME_MODES[(i + 1) % THEME_MODES.length]
}

/** Accents whose tokens live in src/styles/archive/ and aren't shipped yet. */
export const ARCHIVED_ACCENTS: readonly ThemeAccent[] = ['cobalt']

export interface ThemeOption {
  mode: ThemeMode
  accent: ThemeAccent
  label: string
  /** Literal preview colors: the swatch must show the theme it selects, not the active one. */
  preview: { surface: string; chrome?: string; accent: string }
}

export const THEME_OPTIONS: ThemeOption[] = [
  { mode: 'dark', accent: 'signal', label: 'Dark', preview: { surface: '#15181a', accent: '#f8f546' } },
  {
    mode: 'hybrid',
    accent: 'signal',
    label: 'Hybrid',
    preview: { surface: '#e5e8e4', chrome: '#272c2e', accent: '#f8f546' },
  },
  { mode: 'light', accent: 'signal', label: 'Light', preview: { surface: '#f7f7f5', accent: '#f8f546' } },
]
