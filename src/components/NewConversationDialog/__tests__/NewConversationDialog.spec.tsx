import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '../../../api/client'
import { createConversation, getConversations } from '../../../api/conversations'
import { getUsers } from '../../../api/users'
import { ConversationsProvider } from '../../../context/ConversationsContext'
import { conversations } from '../../../test/fixtures'
import { AppHeader } from '../../AppHeader/AppHeader'

jest.mock('../../../api/conversations')
jest.mock('../../../api/users')

const push = jest.fn()
jest.mock('next/router', () => ({ useRouter: () => ({ query: {}, push }) }))

const users = [
  { id: 1, nickname: 'Thibaut', token: 'x' },
  { id: 2, nickname: 'Jeremie', token: 'x' },
  { id: 3, nickname: 'Patrick', token: 'x' },
  { id: 4, nickname: 'Elodie', token: 'x' },
  { id: 5, nickname: 'Zoé', token: 'x' },
]

const createMock = jest.mocked(createConversation)

const openDialog = async () => {
  render(
    <ConversationsProvider userId={1}>
      <AppHeader />
    </ConversationsProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle conversation' }))
  return screen.getByRole('dialog', { name: 'Nouvelle conversation' })
}

beforeEach(() => {
  push.mockReset()
  createMock.mockReset()
  jest.mocked(getConversations).mockResolvedValue(conversations)
  jest.mocked(getUsers).mockResolvedValue(users)
})

describe('NewConversationDialog', () => {
  it('loads users when opened, without the logged user', async () => {
    const dialog = await openDialog()

    await within(dialog).findByRole('button', { name: /Zoé/ })
    expect(within(dialog).getByRole('searchbox')).toHaveFocus()
    expect(within(dialog).queryByRole('button', { name: /Thibaut/ })).not.toBeInTheDocument()
    expect(getUsers).toHaveBeenCalledTimes(1)
  })

  it('filters users with the search field', async () => {
    const dialog = await openDialog()
    await within(dialog).findByRole('button', { name: /Zoé/ })

    await userEvent.type(within(dialog).getByRole('searchbox'), 'pat')

    expect(within(dialog).getByRole('button', { name: /Patrick/ })).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: /Zoé/ })).not.toBeInTheDocument()

    await userEvent.clear(within(dialog).getByRole('searchbox'))
    await userEvent.type(within(dialog).getByRole('searchbox'), 'xyz')
    expect(within(dialog).getByText('Aucun utilisateur trouvé.')).toBeInTheDocument()
  })

  it('opens the existing conversation instead of creating a duplicate', async () => {
    const dialog = await openDialog()

    const jeremie = await within(dialog).findByRole('button', { name: /Jeremie/ })
    expect(jeremie).toHaveTextContent('Conversation existante')
    await userEvent.click(jeremie)

    expect(createMock).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith('/conversations/1')
  })

  it('creates a conversation with a complete body and navigates to it', async () => {
    createMock.mockImplementation(async (payload) => ({ ...payload, id: 10 }))
    const dialog = await openDialog()

    await userEvent.click(await within(dialog).findByRole('button', { name: /Zoé/ }))

    expect(createMock).toHaveBeenCalledWith({
      senderId: 1,
      senderNickname: 'Thibaut',
      recipientId: 5,
      recipientNickname: 'Zoé',
      lastMessageTimestamp: expect.any(Number),
    })
    await waitFor(() => expect(push).toHaveBeenCalledWith('/conversations/10'))
    expect(dialog).not.toHaveAttribute('open')
  })

  it('sends only one request on double click', async () => {
    let resolve: () => void = () => {}
    createMock.mockImplementation(
      (payload) => new Promise((r) => (resolve = () => r({ ...payload, id: 11 }))),
    )
    const dialog = await openDialog()
    const zoe = await within(dialog).findByRole('button', { name: /Zoé/ })

    fireEvent.click(zoe)
    fireEvent.click(zoe)

    expect(createMock).toHaveBeenCalledTimes(1)
    resolve()
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1))
  })

  it('shows an error inside the dialog when creation fails', async () => {
    createMock.mockRejectedValue(new ApiError('http', 'down', 503))
    const dialog = await openDialog()

    await userEvent.click(await within(dialog).findByRole('button', { name: /Zoé/ }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Impossible de créer la conversation',
    )
    expect(push).not.toHaveBeenCalled()
    expect(dialog).toHaveAttribute('open')
  })

  it('closes with Escape (native cancel) and gives focus back to the trigger', async () => {
    const dialog = await openDialog()
    await within(dialog).findByRole('button', { name: /Zoé/ })

    // Browsers turn Escape into a "cancel" then "close" event on a modal dialog.
    fireEvent(dialog, new Event('cancel'))
    act(() => (dialog as HTMLDialogElement).close())

    await waitFor(() => expect(dialog).not.toHaveAttribute('open'))
    expect(screen.getByRole('button', { name: 'Nouvelle conversation' })).toHaveFocus()
  })

  it('shows an error with retry when users cannot be loaded', async () => {
    jest.mocked(getUsers)
      .mockRejectedValueOnce(new ApiError('network', 'offline'))
      .mockResolvedValueOnce(users)
    const dialog = await openDialog()

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Connexion impossible')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Réessayer maintenant' }))

    expect(await within(dialog).findByRole('button', { name: /Zoé/ })).toBeInTheDocument()
  })

  it('closes on backdrop click and with the close button', async () => {
    const dialog = await openDialog()
    await within(dialog).findByRole('button', { name: /Zoé/ })

    fireEvent.click(dialog) // the <dialog> element itself = the backdrop area
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'))

    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle conversation' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Fermer' }))
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'))
  })
})
