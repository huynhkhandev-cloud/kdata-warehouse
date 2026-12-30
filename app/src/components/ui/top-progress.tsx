import { useIsFetching, useIsMutating } from '@tanstack/react-query'

/** Thin cobalt bar at the very top while any request is in flight. */
export function TopProgress() {
  const busy = useIsFetching() + useIsMutating() > 0
  return <div aria-hidden className={`top-progress ${busy ? 'top-progress-on' : ''}`} />
}
