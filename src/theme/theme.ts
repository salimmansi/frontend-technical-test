/*
 * Theme preference: "system" follows the OS setting, "light" / "dark" force it.
 *
 * The preference lives in localStorage (absent = system). What the CSS sees is the
 * *resolved* theme, written to <html data-theme="light|dark">.
 * The same rules run before the first paint in themeScript.ts (no flash);
 * this module is the React-side twin used when the user changes the setting.
 */

export type ThemePreference = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'theme'
export const THEME_CHANGE_EVENT = 'themechange'
export const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Browser UI color (mobile address bar), matches --color-surface of each theme. */
export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#ffffff',
  dark: '#181c1f',
}

export const THEME_ORDER: readonly ThemePreference[] = ['system', 'light', 'dark']

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark'
}

/** Next preference in the toggle cycle: system → light → dark → system. */
export function nextPreference(current: ThemePreference): ThemePreference {
  return THEME_ORDER[(THEME_ORDER.indexOf(current) + 1) % THEME_ORDER.length]
}

export function resolveTheme(preference: ThemePreference, systemIsDark: boolean): ResolvedTheme {
  if (preference === 'system') return systemIsDark ? 'dark' : 'light'
  return preference
}

function systemIsDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches
}

/** Saved preference; "system" when nothing (or something invalid) is stored. */
export function readPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isThemePreference(stored) ? stored : 'system'
  } catch {
    return 'system' // storage blocked (private mode, sandboxed iframe…)
  }
}

/** Puts the resolved theme on <html> and the browser UI color in <meta name="theme-color">. */
export function applyResolvedTheme(preference: ThemePreference): ResolvedTheme {
  const theme = resolveTheme(preference, systemIsDark())
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])
  return theme
}

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Swaps the colors with a cross-fade when the browser supports View Transitions
 * (it snapshots the page, applies the change, then fades old → new: no CSS
 * transition on every element needed). Otherwise, or with reduced motion: instant.
 */
function withViewTransition(update: () => void): void {
  if (typeof document.startViewTransition !== 'function' || prefersReducedMotion()) {
    update()
    return
  }
  document.startViewTransition(update)
}

/** Saves the user's choice, applies it, and tells subscribers (the toggle). */
export function setPreference(preference: ThemePreference): void {
  try {
    if (preference === 'system') window.localStorage.removeItem(THEME_STORAGE_KEY)
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // Not persisted, but still applied for this page view.
  }
  withViewTransition(() => applyResolvedTheme(preference))
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT))
}
