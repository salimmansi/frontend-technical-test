import Link from 'next/link'
import type { Correspondent } from '../../utils/getCorrespondent'
import { formatLongDate, toIsoString } from '../../utils/formatDate'
import { Avatar } from '../Avatar/Avatar'
import styles from './Conversation.module.css'

interface ConversationHeaderProps {
  correspondent: Correspondent
  lastMessageTimestamp: number
}

export function ConversationHeader({ correspondent, lastMessageTimestamp }: ConversationHeaderProps) {
  return (
    <header className={styles.header}>
      {/* Only visible on mobile: on desktop the list is already on screen */}
      <Link href="/" className={styles.back} aria-label="Retour aux conversations">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
          <path fill="currentColor" d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z" />
        </svg>
      </Link>
      <Avatar userId={correspondent.id} nickname={correspondent.nickname} />
      <div className={styles.headerText}>
        <h2 className={styles.headerTitle}>{correspondent.nickname}</h2>
        <p className={styles.headerSubtitle}>
          Dernier message{' '}
          <time dateTime={toIsoString(lastMessageTimestamp)}>
            {formatLongDate(lastMessageTimestamp)}
          </time>
        </p>
      </div>
    </header>
  )
}
