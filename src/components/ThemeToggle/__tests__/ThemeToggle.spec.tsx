import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import { THEME_STORAGE_KEY } from '../../../theme/theme'
import { mockSystemTheme } from '../../../test/matchMedia'
import { ThemeToggle } from '../ThemeToggle'

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
  mockSystemTheme(false)
})

describe('ThemeToggle', () => {
  it('cycles automatique → clair → sombre → automatique and persists the choice', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)

    const button = screen.getByRole('button', { name: /^Thème automatique/ })
    await user.click(button)
    expect(button).toHaveAccessibleName('Thème clair. Passer au thème sombre')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')

    await user.click(button)
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('status')).toHaveTextContent('Thème sombre')

    await user.click(button)
    expect(button).toHaveAccessibleName(/^Thème automatique/)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
  })

  it('animates the icon only after a press, not on page load', async () => {
    const user = userEvent.setup()
    const { container } = render(<ThemeToggle />)
    expect(container.querySelector('svg')).not.toHaveClass('icon')
    await user.click(screen.getByRole('button'))
    expect(container.querySelector('svg')).toHaveClass('icon')
  })

  it('starts from the saved preference', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    render(<ThemeToggle />)
    expect(screen.getByRole('button', { name: /^Thème sombre/ })).toBeInTheDocument()
  })

  it('updates when the preference changes in another tab', () => {
    render(<ThemeToggle />)
    act(() => {
      localStorage.setItem(THEME_STORAGE_KEY, 'light')
      window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY }))
    })
    expect(screen.getByRole('button', { name: /^Thème clair/ })).toBeInTheDocument()
  })

  it('has no accessibility violations', async () => {
    const { container } = render(<ThemeToggle />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
