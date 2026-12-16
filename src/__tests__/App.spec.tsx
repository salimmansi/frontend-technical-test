import { render, screen } from '@testing-library/react'
import { getConversations } from '../api/conversations'
import { ConversationsProvider } from '../context/ConversationsContext'
import Home from '../pages'
import { conversations } from '../test/fixtures'

jest.mock('../api/conversations')
jest.mock('next/router', () => ({ useRouter: () => ({ query: {}, push: jest.fn() }) }))

describe('Home page', () => {
  it('renders the inbox: header, conversation list and placeholder', async () => {
    jest.mocked(getConversations).mockResolvedValue(conversations)

    render(
      <ConversationsProvider userId={1}>
        {Home.getLayout!(<Home />)}
      </ConversationsProvider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Messages' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Conversations' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Sélectionnez une conversation' })).toBeInTheDocument()
    expect(await screen.findAllByRole('link', { name: /Elodie|Jeremie|Patrick/ })).toHaveLength(3)
  })

  it('offers a skip link to the main content for keyboard users', async () => {
    jest.mocked(getConversations).mockResolvedValue(conversations)
    render(
      <ConversationsProvider userId={1}>
        {Home.getLayout!(<Home />)}
      </ConversationsProvider>,
    )

    const skipLink = screen.getByRole('link', { name: 'Aller au contenu principal' })
    expect(skipLink).toHaveAttribute('href', '#main-content')
    expect(document.getElementById('main-content')).toHaveAttribute('tabindex', '-1')
    // One <main> wraps the whole inbox: it stays visible on mobile, where "/" hides the conversation pane.
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('navigation', { name: 'Conversations' }))
    expect(screen.getByRole('main')).toContainElement(document.getElementById('main-content'))
    await screen.findAllByRole('link', { name: /Jeremie/ })
  })
})
