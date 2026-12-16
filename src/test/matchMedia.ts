/** Fake matchMedia for jsdom: lets a test flip the OS dark mode setting. */
export function mockSystemTheme(initialDark: boolean) {
  const listeners = new Set<() => void>()
  const media = {
    matches: initialDark,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }
  window.matchMedia = jest.fn().mockReturnValue(media)
  return {
    setDark(dark: boolean) {
      media.matches = dark
      listeners.forEach((listener) => listener())
    },
  }
}
