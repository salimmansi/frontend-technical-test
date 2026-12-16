import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UiMessage } from '../../../types/message'
import { MESSAGES_PAGE_SIZE, MessageList } from '../MessageList'

const makeMessages = (count: number): UiMessage[] =>
  Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    clientId: `server-${i + 1}`,
    conversationId: 1,
    authorId: i % 2 === 0 ? 1 : 2,
    timestamp: 1625637849 + i,
    body: `Message ${i + 1}`,
    status: 'sent',
  }))

const renderList = (messages: UiMessage[]) =>
  render(
    <MessageList
      messages={messages}
      loggedUserId={1}
      correspondentName="Jeremie"
      onRetry={jest.fn()}
      onDiscard={jest.fn()}
    />,
  )

describe('MessageList', () => {
  it('renders only the most recent messages of a long conversation', () => {
    renderList(makeMessages(120))

    const log = screen.getByRole('log')
    expect(within(log).getAllByRole('listitem')).toHaveLength(MESSAGES_PAGE_SIZE)
    expect(within(log).getByText('Message 120')).toBeInTheDocument()
    expect(within(log).queryByText('Message 70')).not.toBeInTheDocument()
  })

  it('reveals older messages on demand', async () => {
    renderList(makeMessages(120))

    await userEvent.click(screen.getByRole('button', { name: 'Afficher les messages précédents (70)' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(100)

    await userEvent.click(screen.getByRole('button', { name: 'Afficher les messages précédents (20)' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(120)
    expect(screen.queryByRole('button', { name: /messages précédents/ })).not.toBeInTheDocument()
  })

  it('animates only messages that arrive after the conversation opened', () => {
    const initial = makeMessages(3)
    const props = { loggedUserId: 1, correspondentName: 'Jeremie', onRetry: jest.fn(), onDiscard: jest.fn() }
    const { rerender } = render(<MessageList messages={initial} {...props} />)
    const items = () => within(screen.getByRole('log')).getAllByRole('listitem')
    items().forEach((item) => expect(item).not.toHaveClass('enter'))

    rerender(<MessageList messages={makeMessages(4)} {...props} />)
    expect(items()[3]).toHaveClass('enter')
    expect(items()[0]).not.toHaveClass('enter')
  })

  it('shows no button for a short conversation', () => {
    renderList(makeMessages(3))
    expect(screen.queryByRole('button', { name: /messages précédents/ })).not.toBeInTheDocument()
  })

  it('renders message content as text, never as HTML (XSS)', () => {
    const [message] = makeMessages(1)
    renderList([{ ...message, body: '<img src=x onerror="alert(1)">' }])

    expect(screen.getByText('<img src=x onerror="alert(1)">')).toBeInTheDocument()
    expect(document.querySelector('img')).toBeNull()
  })
})
