import { render, screen, waitFor } from '@testing-library/react'
import type { AppProps } from 'next/app'
import { getConversations } from '../api/conversations'
import NotFoundPage from '../pages/404'
import ServerErrorPage from '../pages/500'
import App from '../pages/_app'
import { conversations } from '../test/fixtures'
import type { NextPageWithLayout } from '../types/page'

jest.mock('../api/conversations')

describe('static pages', () => {
  it('404 page offers a way back', () => {
    render(<NotFoundPage />)
    expect(screen.getByRole('heading', { name: 'Page introuvable' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Retour aux messages' })).toHaveAttribute('href', '/')
  })

  it('500 page reassures the user, in the right language', () => {
    render(<ServerErrorPage />)
    expect(screen.getByRole('heading', { name: 'Nos serveurs font une petite pause' })).toBeInTheDocument()
    expect(screen.getByText(/It's not you, it's me/)).toHaveAttribute('lang', 'en')
  })
})

describe('_app', () => {
  beforeEach(() => jest.mocked(getConversations).mockResolvedValue(conversations))

  const renderApp = (Component: NextPageWithLayout) =>
    render(<App {...({ Component, pageProps: {} } as unknown as AppProps)} />)

  it('renders a page with its layout inside the providers', async () => {
    const Page: NextPageWithLayout = () => <p>contenu</p>
    Page.getLayout = (page) => <section aria-label="layout">{page}</section>

    renderApp(Page)

    expect(screen.getByRole('region', { name: 'layout' })).toHaveTextContent('contenu')
    expect(getConversations).toHaveBeenCalledWith(1, expect.any(AbortSignal))
    await waitFor(() => expect(getConversations).toHaveBeenCalledTimes(1))
    await screen.findByText('contenu')
  })

  it('renders a page without layout as is', async () => {
    renderApp(() => <p>sans layout</p>)
    expect(screen.getByText('sans layout')).toBeInTheDocument()
    // let the provider finish loading the list before the test ends
    await waitFor(() => expect(getConversations).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
})
