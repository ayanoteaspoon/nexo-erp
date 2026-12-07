import * as React from 'react'

export type TextDirection = 'ltr' | 'rtl'

export interface LocaleConfig {
  /** BCP 47 locale tag, e.g. `'en-US'`, `'es-CL'`, `'ja-JP'`, `'ar-SA'`. */
  locale: string
  /** ISO 4217 currency code, e.g. `'USD'`, `'EUR'`, `'CLP'`, `'JPY'`. */
  currency: string
  dir: TextDirection
}

export interface LocaleContextValue extends LocaleConfig {
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string
  formatCurrency: (value: number, currencyOverride?: string) => string
  formatDate: (value: Date | number, options?: Intl.DateTimeFormatOptions) => string
}

const DEFAULT_CONFIG: LocaleConfig = {
  locale: 'en-US',
  currency: 'USD',
  dir: 'ltr',
}

function makeLocaleValue(cfg: LocaleConfig): LocaleContextValue {
  return {
    ...cfg,
    formatNumber: (value, options) => new Intl.NumberFormat(cfg.locale, options).format(value),
    formatCurrency: (value, currencyOverride) =>
      new Intl.NumberFormat(cfg.locale, {
        style: 'currency',
        currency: currencyOverride ?? cfg.currency,
      }).format(value),
    formatDate: (value, options) =>
      new Intl.DateTimeFormat(cfg.locale, options ?? { dateStyle: 'medium' }).format(value),
  }
}

const DEFAULT_VALUE = makeLocaleValue(DEFAULT_CONFIG)

const LocaleContext = React.createContext<LocaleContextValue>(DEFAULT_VALUE)

export function useLocale(): LocaleContextValue {
  return React.useContext(LocaleContext)
}

export interface LocaleProviderProps {
  locale?: string
  currency?: string
  dir?: TextDirection
  /** Applies `dir` and `lang` to a wrapper container when set. */
  applyDir?: boolean
  className?: string
  children: React.ReactNode
}

/**
 * Shared formatting and text-direction provider for numbers, currencies, and
 * dates. Drop it at the app root (or scope it around a widget) so every
 * Signal control formats consistently without per-component locale props.
 */
export function LocaleProvider({
  locale = DEFAULT_CONFIG.locale,
  currency = DEFAULT_CONFIG.currency,
  dir = DEFAULT_CONFIG.dir,
  applyDir = false,
  className,
  children,
}: LocaleProviderProps) {
  const value = React.useMemo(
    () => makeLocaleValue({ locale, currency, dir }),
    [locale, currency, dir]
  )

  return (
    <LocaleContext.Provider value={value}>
      {applyDir ? (
        <div dir={dir} lang={locale} className={className}>
          {children}
        </div>
      ) : (
        children
      )}
    </LocaleContext.Provider>
  )
}
