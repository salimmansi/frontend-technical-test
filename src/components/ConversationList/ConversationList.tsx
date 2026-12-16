import { useMemo } from 'react'
import { useConversations } from '../../context/ConversationsContext'
import type { Conversation } from '../../types/conversation'
import type { User } from '../../types/user'
import { ConversationListItem } from './ConversationListItem'
import styles from './ConversationList.module.css'

interface ConversationListProps {
  loggedUserId: User['id']
  activeConversationId?: Conversation['id'] | null
}

const SKELETON_ROWS = 5

export function ConversationList({ loggedUserId, activeConversationId }: ConversationListProps) {
  const { status, conversations, reload } = useConversations()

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
      <div role="alert" className={`${styles.wrapper} ${styles.feedback}`}>
        <p>Impossible de charger vos conversations.</p>
        <button type="button" className={styles.retry} onClick={reload}>
          Réessayer
        </button>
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
