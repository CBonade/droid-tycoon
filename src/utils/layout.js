import { useSyncExternalStore } from 'react'
import { WIDE_QUERY } from './wideQuery'

// True while the two-pane layout applies
export function useWide() {
  return useSyncExternalStore(
    cb => {
      const mq = window.matchMedia(WIDE_QUERY)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia(WIDE_QUERY).matches,
  )
}
