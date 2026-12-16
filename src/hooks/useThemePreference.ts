import { useCallback, useSyncExternalStore } from 'react'
import { readPreference, setPreference, THEME_CHANGE_EVENT, THEME_STORAGE_KEY, type ThemePreference } from '../theme/theme'

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) onChange()
  }
  window.addEventListener(THEME_CHANGE_EVENT, onChange) // this tab
  window.addEventListener('storage', onStorage) // other tabs
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

// The server can't know the stored preference: render "system", React then
// re-renders with the real value right after hydration (no mismatch warning).
const getServerSnapshot = (): ThemePreference => 'system'

/** The saved theme preference and a setter; stays in sync across tabs. */
export function useThemePreference() {
  const preference = useSyncExternalStore(subscribe, readPreference, getServerSnapshot)
  const update = useCallback((next: ThemePreference) => setPreference(next), [])
  return [preference, update] as const
}
