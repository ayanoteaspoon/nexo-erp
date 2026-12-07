import { useEffect, useState } from 'react'

/**
 * Layout breakpoints (CSS px):
 *   phone   < 640   — iPhone / Galaxy portrait, Z Fold cover screen
 *   compact < 1200  — tablets portrait and 4:3 / 5:4 landscape, Z Fold open,
 *                     Surface Duo; 16:9 tablet landscape and up get desktop.
 */
export const MEDIA = {
  phone: '(max-width: 639px)',
  compact: '(max-width: 1199px)',
} as const

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(query).matches
  )
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}
