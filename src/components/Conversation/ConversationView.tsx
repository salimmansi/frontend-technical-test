import { useConversations } from '../../context/ConversationsContext'
import { useAutoRetry } from '../../hooks/useAutoRetry'
import { useMessages } from '../../hooks/useMessages'
import type { Conversation } from '../../types/conversation'
import type { User } from '../../types/user'
import { getCorrespondent } from '../../utils/getCorrespondent'
import { ErrorState } from '../ErrorState/ErrorState'
import { ConversationHeader } from './ConversationHeader'
import { MessageComposer } from './MessageComposer'
import { MessageList } from './MessageList'
import styles from './Conversation.module.css'

interface ConversationViewProps {
  conversation: Conversation
  loggedUserId: User['id']
}

export function ConversationView({ conversation, loggedUserId }: ConversationViewProps) {
  const { touchConversation } = useConversations()
  const correspondent = getCorrespondent(conversation, loggedUserId)

  const { status, messages, error, isConnectionUnstable, send, retry, discard, reload } = useMessages({
    conversationId: conversation.id,
    authorId: loggedUserId,
    onMessageSent: (message) => touchConversation(conversation.id, message.timestamp),
  })

  const { secondsLeft, retryNow } = useAutoRetry(status, reload)

  // The header shows the most recent of: list data / messages on screen.
  const lastTimestamp = Math.max(
    conversation.lastMessageTimestamp,
    ...messages.filter((m) => m.status === 'sent').map((m) => m.timestamp),
  )

  return (
    <section className={styles.conversation} aria-label={`Conversation avec ${correspondent.nickname}`}>
      <ConversationHeader correspondent={correspondent} lastMessageTimestamp={lastTimestamp} />

      {status === 'loading' && messages.length === 0 && (
        <div className={styles.messagesEmpty} role="status">
          <span className={styles.spinner} aria-hidden="true" />
          <span className="visually-hidden">Chargement des messages…</span>
        </div>
      )}

      {status === 'error' && (
        <ErrorState error={error} onRetry={retryNow} secondsLeft={secondsLeft} />
      )}

      {isConnectionUnstable && (
        <p className={styles.unstable} role="status">
          Connexion instable : les nouveaux messages peuvent arriver avec du retard.
        </p>
      )}

      {status === 'success' && (
        <MessageList
          messages={messages}
          loggedUserId={loggedUserId}
          correspondentName={correspondent.nickname}
          onRetry={retry}
          onDiscard={discard}
        />
      )}

      {/* The composer stays usable even if the history failed to load. */}
      <MessageComposer onSend={send} recipientName={correspondent.nickname} />
    </section>
  )
}
