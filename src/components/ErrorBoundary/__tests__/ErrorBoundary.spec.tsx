import { render, screen } from '@testing-library/react'
import { ErrorBoundary } from '../ErrorBoundary'

const Broken = (): never => {
  throw new Error('boom')
}

describe('ErrorBoundary', () => {
  it('renders its children when nothing breaks', () => {
    render(
      <ErrorBoundary>
        <p>Tout va bien</p>
      </ErrorBoundary>,
    )
    expect(screen.getByText('Tout va bien')).toBeInTheDocument()
  })

  it('shows a friendly fallback instead of a blank page when a component crashes', () => {
    // React logs caught errors: silence the expected noise in the test output.
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    )

    expect(screen.getByRole('heading', { name: "Oups, quelque chose s'est mal passé" })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Recharger la page' })).toBeInTheDocument()
    consoleError.mockRestore()
  })
})
