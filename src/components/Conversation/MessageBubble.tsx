import { memo } from 'react'
import type { UiMessage } from '../../types/message'
import { formatTime, toIsoString } from '../../utils/formatDate'
import styles from './Conversation.module.css'

interface MessageBubbleProps {
  message: UiMessage
  isMine: boolean
  /** Arrived after the conversation was opened: plays the enter animation. */
  isNew?: boolean
  /** Shown above the bubble for the other person's messages (as in the sketches). */
  authorName?: string
  onRetry: (clientId: string) => void
  onDiscard: (clientId: string) => void
}

// memo: a new incoming message doesn't re-render the whole history.
export const MessageBubble = memo(function MessageBubble({
  message,
  isMine,
  isNew = false,
  authorName,
  onRetry,
  onDiscard,
}: MessageBubbleProps) {
  return (
    <li
      className={`${styles.messageRow} ${isMine ? styles.mine : styles.theirs} ${
        message.status === 'sending' ? styles.sending : ''
      } ${isNew ? styles.enter : ''}`}
    >
      {authorName && <span className={styles.author}>{authorName}</span>}
      <p className={styles.bubble}>
        {isMine && <span className="visually-hidden">Vous : </span>}
        {/* Rendered as text by React: HTML in a message is never interpreted (no XSS) */}
        {message.body}
      </p>
      <span className={styles.meta}>
        {message.status === 'sending' && 'Envoi…'}
        {message.status === 'sent' && (
          <time dateTime={toIsoString(message.timestamp)}>{formatTime(message.timestamp)}</time>
        )}
        {message.status === 'failed' && (
          <span className={styles.failed} role="alert">
            Échec de l&apos;envoi.{' '}
            <button type="button" className={styles.linkButton} onClick={() => onRetry(message.clientId)}>
              Réessayer
            </button>{' '}
            ·{' '}
            <button type="button" className={styles.linkButton} onClick={() => onDiscard(message.clientId)}>
              Supprimer
            </button>
          </span>
        )}
      </span>
    </li>
  )
})
