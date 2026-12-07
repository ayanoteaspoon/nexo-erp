import { lazy, memo, useState, type ComponentType } from 'react'

type Preloadable<C> = C & { preload: () => Promise<unknown> }

/**
 * `React.lazy` for a named export, with `preload()`.
 *
 * Once the module has loaded (preloaded or rendered before), new instances
 * render the real component directly, so nothing suspends and no fallback
 * frame flashes. Each instance picks its path once at mount, so an instance
 * never swaps element types (and never loses state). The wrapper is memoized
 * so a lazily mounted dialog doesn't re-render with its unchanged parent.
 */
export function lazyNamed<M extends Record<K, ComponentType<any>>, K extends keyof M & string>(
  load: () => Promise<M>,
  name: K
): Preloadable<M[K]> {
  type P = M[K] extends ComponentType<infer Q> ? Q : never
  type C = ComponentType<P>
  let loaded: C | null = null
  let pending: Promise<C> | null = null
  const preload = () =>
    (pending ??= load().then((m) => {
      loaded = m[name] as unknown as C
      return loaded
    }))
  const Lazy = lazy(async () => ({ default: await preload() }))

  function LazyNamed(props: P) {
    const [Direct] = useState(() => loaded)
    const Render = (Direct ?? Lazy) as C
    return <Render {...(props as P & object)} />
  }
  LazyNamed.displayName = `Lazy(${name})`
  return Object.assign(memo(LazyNamed), { preload }) as unknown as Preloadable<M[K]>
}

/** True from the first time `open` is true: a lazy dialog mounts on first use, then stays mounted for its exit animation. */
export function useOpenedOnce(open: boolean): boolean {
  const [opened, setOpened] = useState(open)
  if (open && !opened) setOpened(true)
  return opened || open
}
