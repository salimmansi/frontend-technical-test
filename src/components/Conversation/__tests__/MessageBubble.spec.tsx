import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UiMessage } from '../../../types/message'
import { MessageBubble } from '../MessageBubble'

const base: UiMessage = {
  id: 1,
  clientId: 'local-1',
  conversationId: 1,
  authorId: 1,
  timestamp: 1625637849,
  body: 'Bonjour',
  status: 'sent',
}

const renderBubble = (message: UiMessage, isMine = true) => {
  const onRetry = jest.fn()
  const onDiscard = jest.fn()
  render(
    <ul>
      <MessageBubble
        message={message}
        isMine={isMine}
        authorName={isMine ? undefined : 'Jeremie'}
        onRetry={onRetry}
        onDiscard={onDiscard}
      />
    </ul>,
  )
  return { onRetry, onDiscard }
}

describe('MessageBubble', () => {
  it('shows the time of a sent message', () => {
    renderBubble(base)
    expect(screen.getByText(/^\d{2}:\d{2}$/)).toBeInTheDocument()
  })

  it('shows a pending state while sending', () => {
    renderBubble({ ...base, id: null, status: 'sending' })
    expect(screen.getByText('Envoi…')).toBeInTheDocument()
  })

  it('lets the user retry or delete a failed message', async () => {
    const { onRetry, onDiscard } = renderBubble({ ...base, id: null, status: 'failed' })

    expect(screen.getByRole('alert')).toHaveTextContent("Échec de l'envoi")
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }))

    expect(onRetry).toHaveBeenCalledWith('local-1')
    expect(onDiscard).toHaveBeenCalledWith('local-1')
  })

  it("shows the author's name above the other person's messages", () => {
    renderBubble({ ...base, authorId: 2 }, false)
    expect(screen.getByText('Jeremie')).toBeInTheDocument()
    expect(screen.queryByText('Vous :')).not.toBeInTheDocument()
  })
})
