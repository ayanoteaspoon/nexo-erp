import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import type { ToastItem } from '@/components/ui/toast'
import type { ThemeMode } from '@/data/theme'

/**
 * Shared state for the built-in catalog demos. Demo-local state lives in each
 * demo; only values that several demos read (temperature, model, theme) live
 * here, so changing one re-renders just the demos that read it.
 *
 * Actions and state are separate contexts: the actions object is stable, so
 * demos that only notify or open the command palette never re-render when a
 * shared value changes.
 */
interface CatalogDemoState {
  theme: ThemeMode
  tempVal: number[]
  selectVal: string
}

interface CatalogDemoActions {
  onNotify: (toast: Omit<ToastItem, 'id'>) => void
  onOpenCommand: () => void
  onToggleTheme: () => void
  setTempVal: Dispatch<SetStateAction<number[]>>
  setSelectVal: Dispatch<SetStateAction<string>>
}

const StateContext = createContext<CatalogDemoState | null>(null)
const ActionsContext = createContext<CatalogDemoActions | null>(null)

export function CatalogDemoProvider({
  theme,
  onNotify,
  onOpenCommand,
  onToggleTheme,
  children,
}: Pick<CatalogDemoState, 'theme'> &
  Pick<CatalogDemoActions, 'onNotify' | 'onOpenCommand' | 'onToggleTheme'> & { children: ReactNode }) {
  const [tempVal, setTempVal] = useState([0.85])
  const [selectVal, setSelectVal] = useState('gemini-2.5-pro')
  const state = useMemo(() => ({ theme, tempVal, selectVal }), [theme, tempVal, selectVal])
  const actions = useMemo(
    () => ({ onNotify, onOpenCommand, onToggleTheme, setTempVal, setSelectVal }),
    [onNotify, onOpenCommand, onToggleTheme]
  )
  return (
    <ActionsContext.Provider value={actions}>
      <StateContext.Provider value={state}>{children}</StateContext.Provider>
    </ActionsContext.Provider>
  )
}

export function useCatalogDemoState() {
  const ctx = useContext(StateContext)
  if (!ctx) throw new Error('useCatalogDemoState must be used inside <CatalogDemoProvider>')
  return ctx
}

export function useCatalogDemoActions() {
  const ctx = useContext(ActionsContext)
  if (!ctx) throw new Error('useCatalogDemoActions must be used inside <CatalogDemoProvider>')
  return ctx
}
