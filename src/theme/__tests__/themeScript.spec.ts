import { THEME_STORAGE_KEY } from '../theme'
import { themeScript } from '../themeScript'
import { mockSystemTheme } from '../../test/matchMedia'

const run = () => new Function(themeScript)()
const theme = () => document.documentElement.getAttribute('data-theme')

beforeEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.head.innerHTML = '<meta name="theme-color" content="#ffffff">'
})

describe('inline theme script (runs before first paint)', () => {
  it('follows the OS setting when no preference is saved', () => {
    mockSystemTheme(true)
    run()
    expect(theme()).toBe('dark')
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content', '#181c1f')
  })

  it('uses the saved preference over the OS setting', () => {
    mockSystemTheme(true)
    localStorage.setItem(THEME_STORAGE_KEY, 'light')
    run()
    expect(theme()).toBe('light')
  })

  it('follows live OS changes in "system" mode only', () => {
    const system = mockSystemTheme(false)
    run()
    expect(theme()).toBe('light')
    system.setDark(true)
    expect(theme()).toBe('dark')

    localStorage.setItem(THEME_STORAGE_KEY, 'light')
    system.setDark(true)
    expect(theme()).toBe('light')
  })

  it('applies a change made in another tab', () => {
    mockSystemTheme(false)
    run()
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY }))
    expect(theme()).toBe('dark')
  })

  it('never throws: without matchMedia the page simply stays light', () => {
    // @ts-expect-error simulate an old browser
    delete window.matchMedia
    expect(run).not.toThrow()
    expect(theme()).toBeNull()
  })
})
