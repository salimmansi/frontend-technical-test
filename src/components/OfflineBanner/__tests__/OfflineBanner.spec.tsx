import { act, render, screen } from '@testing-library/react'
import { OfflineBanner } from '../OfflineBanner'

const setOnline = (online: boolean) => {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online })
  window.dispatchEvent(new Event(online ? 'online' : 'offline'))
}

afterEach(() => setOnline(true))

describe('OfflineBanner', () => {
  it('appears when the browser goes offline and disappears when back online', () => {
    render(<OfflineBanner />)
    expect(screen.queryByText(/hors ligne/)).not.toBeInTheDocument()

    act(() => setOnline(false))
    expect(screen.getByRole('status')).toHaveTextContent('Vous êtes hors ligne')

    act(() => setOnline(true))
    expect(screen.queryByText(/hors ligne/)).not.toBeInTheDocument()
  })
})
