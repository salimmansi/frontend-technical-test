import Link from 'next/link'
import { memo } from 'react'
import type { Conversation } from '../../types/conversation'
import type { User } from '../../types/user'
import { formatShortDate, toIsoString } from '../../utils/formatDate'
import { getCorrespondent } from '../../utils/getCorrespondent'
import { Avatar } from '../Avatar/Avatar'
import styles from './ConversationList.module.css'

interface ConversationListItemProps {
  conversation: Conversation
  loggedUserId: User['id']
  isActive: boolean
}

// memo: when one conversation changes, the other rows don't re-render.
export const ConversationListItem = memo(function ConversationListItem({
  conversation,
  loggedUserId,
  isActive,
}: ConversationListItemProps) {
  const correspondent = getCorrespondent(conversation, loggedUserId)

  return (
    <li>
      <Link
        href={`/conversations/${conversation.id}`}
        className={`${styles.item} ${isActive ? styles.active : ''}`}
        aria-current={isActive ? 'page' : undefined}
      >
        <Avatar userId={correspondent.id} nickname={correspondent.nickname} />
        <span className={styles.text}>
          <span className={styles.nickname}>{correspondent.nickname}</span>
          <time className={styles.date} dateTime={toIsoString(conversation.lastMessageTimestamp)}>
            {formatShortDate(conversation.lastMessageTimestamp)}
          </time>
        </span>
      </Link>
    </li>
  )
})
