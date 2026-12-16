import { useSyncExternalStore } from 'react'

const subscribe = (callback: () => void) => {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

/**
 * true when the browser thinks it has a network connection.
 * useSyncExternalStore: the React-recommended way to read a browser value that
 * changes over time. On the server we assume "online" (no hydration mismatch).
 */
export const useOnlineStatus = () =>
  useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  )

/** Runs `callback` each time the connection comes back. */
export const onReconnect = (callback: () => void) => {
  window.addEventListener('online', callback)
  return () => window.removeEventListener('online', callback)
}
