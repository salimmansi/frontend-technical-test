import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '../api/client'
import { getConversations } from '../api/conversations'
import { getMessages, postMessage } from '../api/messages'
import { ConversationsProvider } from '../context/ConversationsContext'
import ConversationPage from '../pages/conversations/[id]'
import { conversations, messages } from '../test/fixtures'

jest.mock('../api/conversations')
jest.mock('../api/messages')

let routeId = '1'
jest.mock('next/router', () => ({
  useRouter: () => ({ query: { id: routeId }, isReady: true }),
}))

const renderPage = (id: string) => {
  routeId = id
  return render(
    <ConversationsProvider userId={1}>
      <ConversationPage />
    </ConversationsProvider>,
  )
}

beforeEach(() => {
  jest.mocked(getConversations).mockResolvedValue(conversations)
  jest.mocked(getMessages).mockResolvedValue(messages)
  jest.mocked(postMessage).mockImplementation(async (payload) => ({ ...payload, id: 99 }))
})

describe('Conversation page', () => {
  it('shows the correspondent and the messages on the right side', async () => {
    renderPage('1')

    expect(await screen.findByRole('heading', { name: 'Jeremie' })).toBeInTheDocument()
    const log = await screen.findByRole('log', { name: 'Messages avec Jeremie' })
    const items = within(log).getAllByRole('listitem')

    expect(items).toHaveLength(3)
    // my messages are announced as mine, theirs have the author name
    expect(items[0]).toHaveTextContent('Vous : Premier message')
    expect(items[2]).toHaveTextContent('JeremieTroisième message')
  })

  it('sends a message and displays it in the conversation', async () => {
    renderPage('1')

    const input = await screen.findByRole('textbox', { name: 'Message à Jeremie' })
    await userEvent.type(input, 'Toujours disponible ?{Enter}')

    const log = await screen.findByRole('log')
    expect(await within(log).findByText('Toujours disponible ?')).toBeInTheDocument()
    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ conversationId: 1, authorId: 1, body: 'Toujours disponible ?' }),
    )
  })

  it.each(['abc', '-1', '999'])('shows "not found" for the id %p', async (id) => {
    renderPage(id)

    expect(await screen.findByRole('heading', { name: 'Conversation introuvable' })).toBeInTheDocument()
    expect(getMessages).not.toHaveBeenCalledWith(Number(id), expect.anything())
  })

  it('shows the error instead of a blank screen when the list fails (mobile)', async () => {
    jest.mocked(getConversations).mockRejectedValue(new ApiError('network', 'offline'))
    renderPage('1')

    expect(await screen.findByRole('alert')).toHaveTextContent('Connexion impossible')
    expect(screen.getByRole('button', { name: 'Réessayer maintenant' })).toBeInTheDocument()
  })
})
