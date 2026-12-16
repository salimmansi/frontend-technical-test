import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '../../../api/client'
import { getConversations } from '../../../api/conversations'
import { ConversationsProvider } from '../../../context/ConversationsContext'
import { conversations } from '../../../test/fixtures'
import { ConversationList } from '../ConversationList'

jest.mock('../../../api/conversations')
const getConversationsMock = jest.mocked(getConversations)

const renderList = (activeConversationId: number | null = null) =>
  render(
    <ConversationsProvider userId={1}>
      <ConversationList loggedUserId={1} activeConversationId={activeConversationId} />
    </ConversationsProvider>,
  )

beforeEach(() => {
  getConversationsMock.mockReset()
})

describe('ConversationList', () => {
  it('shows a loading state, then the conversations sorted by most recent', async () => {
    getConversationsMock.mockResolvedValue(conversations)
    renderList()

    expect(screen.getByRole('status')).toHaveTextContent('Chargement des conversations')

    const items = await screen.findAllByRole('link')
    // Elodie (1625648667) > Jeremie (1625637849) > Patrick (1620284667)
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('Elodie'),
      expect.stringContaining('Jeremie'),
      expect.stringContaining('Patrick'),
    ])
  })

  it('always shows the other participant, never the logged user', async () => {
    getConversationsMock.mockResolvedValue(conversations)
    renderList()

    const list = await screen.findByRole('list')
    expect(within(list).queryByText('Thibaut')).not.toBeInTheDocument()
  })

  it('links each conversation and marks the active one', async () => {
    getConversationsMock.mockResolvedValue(conversations)
    renderList(1)

    const active = await screen.findByRole('link', { name: /Jeremie/ })
    expect(active).toHaveAttribute('href', '/conversations/1')
    expect(active).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /Patrick/ })).not.toHaveAttribute('aria-current')
  })

  it('shows an empty state when there is no conversation', async () => {
    getConversationsMock.mockResolvedValue([])
    renderList()

    expect(await screen.findByText(/pas encore de conversation/)).toBeInTheDocument()
  })

  it('shows an error and lets the user retry', async () => {
    getConversationsMock
      .mockRejectedValueOnce(new ApiError('http', 'Server answered 503', 503))
      .mockResolvedValueOnce(conversations)
    renderList()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Impossible de charger vos conversations')

    await userEvent.click(within(alert).getByRole('button', { name: 'Réessayer' }))

    await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(3))
    expect(getConversationsMock).toHaveBeenCalledTimes(2)
  })
})
