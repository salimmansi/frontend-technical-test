import { useMemo } from 'react'
import { useConversations } from '../../context/ConversationsContext'
import { useAutoRetry } from '../../hooks/useAutoRetry'
import type { Conversation } from '../../types/conversation'
import type { User } from '../../types/user'
import { ErrorState } from '../ErrorState/ErrorState'
import { ConversationListItem } from './ConversationListItem'
import styles from './ConversationList.module.css'

interface ConversationListProps {
  loggedUserId: User['id']
  activeConversationId?: Conversation['id'] | null
}

const SKELETON_ROWS = 5

export function ConversationList({ loggedUserId, activeConversationId }: ConversationListProps) {
  const { status, conversations, error, reload } = useConversations()
  const { secondsLeft, retryNow } = useAutoRetry(status, reload)

  // Most recent first. Copy before sorting: never mutate state.
  const sorted = useMemo(
    () => [...conversations].sort((a, b) => b.lastMessageTimestamp - a.lastMessageTimestamp),
    [conversations],
  )

  if (status === 'loading' && conversations.length === 0) {
    return (
      <div role="status" className={styles.wrapper}>
        <span className="visually-hidden">Chargement des conversations…</span>
        <ul className={styles.list} aria-hidden="true">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <li key={index} className={`${styles.item} ${styles.skeleton}`}>
              <span className={styles.skeletonAvatar} />
              <span className={styles.text}>
                <span className={styles.skeletonLine} />
                <span className={`${styles.skeletonLine} ${styles.short}`} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className={`${styles.wrapper} ${styles.feedback}`}>
        <ErrorState error={error} onRetry={retryNow} secondsLeft={secondsLeft} />
      </div>
    )
  }

  if (sorted.length === 0) {
    return (
      <div className={`${styles.wrapper} ${styles.feedback}`}>
        <p>Vous n&apos;avez pas encore de conversation.</p>
      </div>
    )
  }

  return (
    <div className={styles.wrapper}>
      {/* A refresh failed but we still have data: keep it, warn discreetly. */}
      {error && (
        <div className={styles.staleBar} role="status">
          <span>Liste peut-être pas à jour.</span>
          <button type="button" className={styles.staleRetry} onClick={reload}>
            Actualiser
          </button>
        </div>
      )}
      <ul className={styles.list}>
        {sorted.map((conversation) => (
          <ConversationListItem
            key={conversation.id}
            conversation={conversation}
            loggedUserId={loggedUserId}
            isActive={conversation.id === activeConversationId}
          />
        ))}
      </ul>
    </div>
  )
}
