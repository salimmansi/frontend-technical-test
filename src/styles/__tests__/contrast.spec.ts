import { readFileSync } from 'fs'
import { join } from 'path'

/*
 * Guards WCAG AA (4.5:1 for text) in BOTH themes, straight from globals.css:
 * changing a token to a color that fails contrast fails the test suite.
 * (axe can't check contrast in jsdom: there is no rendering.)
 */
const css = readFileSync(join(__dirname, '../globals.css'), 'utf8')

function tokensOf(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  const block = css.slice(start, css.indexOf('\n}', start))
  return Object.fromEntries(Array.from(block.matchAll(/(--color-[\w-]+):\s*(#[0-9a-f]{6})/gi)).map((m) => [m[1], m[2]]))
}

const light = tokensOf(':root')
const dark = { ...light, ...tokensOf("html[data-theme='dark']") }

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

// [text token, background token] pairs actually used by the components
const PAIRS: [string, string][] = [
  ['--color-text', '--color-bg'],
  ['--color-text', '--color-surface'],
  ['--color-text', '--color-warning-bg'],
  ['--color-text', '--color-active-bg'],
  ['--color-text-muted', '--color-bg'],
  ['--color-text-muted', '--color-surface'],
  ['--color-text-muted', '--color-active-bg'],
  ['--color-text-muted', '--color-bubble-theirs'], // disabled send button
  ['--color-brand-text', '--color-surface'],
  ['--color-brand-text', '--color-warning-bg'],
  ['--color-on-brand', '--color-brand-strong'],
  ['--color-on-brand', '--color-brand-hover'],
  ['--color-bubble-mine-text', '--color-bubble-mine'],
  ['--color-bubble-theirs-text', '--color-bubble-theirs'],
  ['--color-danger', '--color-surface'],
  ['--color-danger', '--color-danger-bg'],
  ['--color-inverse-text', '--color-inverse-bg'],
]

describe.each([
  ['light', light],
  ['dark', dark],
])('%s theme contrast', (_, tokens) => {
  it.each(PAIRS)('%s on %s is at least 4.5:1', (fg, bg) => {
    expect(tokens[fg]).toBeDefined()
    expect(tokens[bg]).toBeDefined()
    expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5)
  })
})
