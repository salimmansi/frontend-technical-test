import {
  applyResolvedTheme,
  isThemePreference,
  nextPreference,
  readPreference,
  resolveTheme,
  setPreference,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
} from '../theme'
import { mockSystemTheme } from '../../test/matchMedia'

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
  document.head.innerHTML = '<meta name="theme-color" content="#ffffff">'
})

describe('theme', () => {
  it('cycles system → light → dark → system', () => {
    expect(nextPreference('system')).toBe('light')
    expect(nextPreference('light')).toBe('dark')
    expect(nextPreference('dark')).toBe('system')
  })

  it('resolves "system" from the OS setting and keeps forced themes', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('validates stored values', () => {
    expect(isThemePreference('dark')).toBe(true)
    expect(isThemePreference('blue')).toBe(false)
    expect(isThemePreference(null)).toBe(false)
  })

  it('reads "system" when nothing, or garbage, is stored', () => {
    expect(readPreference()).toBe('system')
    localStorage.setItem(THEME_STORAGE_KEY, '<script>')
    expect(readPreference()).toBe('system')
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    expect(readPreference()).toBe('dark')
  })

  it('falls back to "system" when storage is blocked', () => {
    const spy = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    expect(readPreference()).toBe('system')
    spy.mockRestore()
  })

  it('applies the resolved theme to <html> and the browser UI color', () => {
    mockSystemTheme(true)
    expect(applyResolvedTheme('system')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content', '#181c1f')

    expect(applyResolvedTheme('light')).toBe('light')
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff')
  })

  it('works without matchMedia (light)', () => {
    // @ts-expect-error simulate an old browser / jsdom
    delete window.matchMedia
    expect(applyResolvedTheme('system')).toBe('light')
  })

  it('saves, applies and announces a new preference; "system" clears the storage', () => {
    mockSystemTheme(false)
    const listener = jest.fn()
    window.addEventListener(THEME_CHANGE_EVENT, listener)

    setPreference('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')

    setPreference('system')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(listener).toHaveBeenCalledTimes(2)
    window.removeEventListener(THEME_CHANGE_EVENT, listener)
  })

  describe('cross-fade (View Transitions)', () => {
    afterEach(() => {
      // @ts-expect-error jsdom has no View Transitions
      delete document.startViewTransition
    })

    it('wraps the change in a view transition when supported', () => {
      mockSystemTheme(false)
      const startViewTransition = jest.fn((update: () => void) => update())
      // @ts-expect-error minimal stand-in
      document.startViewTransition = startViewTransition
      setPreference('dark')
      expect(startViewTransition).toHaveBeenCalledTimes(1)
      expect(document.documentElement.dataset.theme).toBe('dark')
    })

    it('switches instantly when the user prefers reduced motion', () => {
      window.matchMedia = jest.fn().mockReturnValue({ matches: true })
      const startViewTransition = jest.fn()
      document.startViewTransition = startViewTransition
      setPreference('light')
      expect(startViewTransition).not.toHaveBeenCalled()
      expect(document.documentElement.dataset.theme).toBe('light')
    })
  })

  it('still applies the theme when storage is blocked', () => {
    mockSystemTheme(false)
    const spy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    setPreference('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    spy.mockRestore()
  })
})
