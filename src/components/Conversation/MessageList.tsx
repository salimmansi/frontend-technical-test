import { Fragment, useLayoutEffect, useMemo, useRef } from 'react'
import type { UiMessage } from '../../types/message'
import type { User } from '../../types/user'
import { formatDay } from '../../utils/formatDate'
import { MessageBubble } from './MessageBubble'
import styles from './Conversation.module.css'

interface MessageListProps {
  messages: UiMessage[]
  loggedUserId: User['id']
  correspondentName: string
  onRetry: (clientId: string) => void
  onDiscard: (clientId: string) => void
}

/** Distance (px) from the bottom under which we consider the user "at the bottom". */
const STICKY_THRESHOLD = 80

export function MessageList({
  messages,
  loggedUserId,
  correspondentName,
  onRetry,
  onDiscard,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const isNearBottomRef = useRef(true)
  const previousCountRef = useRef(0)

  // Group messages by calendar day for the separators.
  const days = useMemo(() => {
    const groups: { label: string; messages: UiMessage[] }[] = []
    for (const message of messages) {
      const label = formatDay(message.timestamp)
      const last = groups[groups.length - 1]
      if (last?.label === label) last.messages.push(message)
      else groups.push({ label, messages: [message] })
    }
    return groups
  }, [messages])

  // Auto-scroll on new messages, but never yank the user away from older messages
  // they're reading. Exception: their own message always scrolls into view.
  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return
    const isFirstRender = previousCountRef.current === 0
    const hasNewMessages = messages.length > previousCountRef.current
    const lastIsMine = messages[messages.length - 1]?.authorId === loggedUserId
    previousCountRef.current = messages.length

    if (isFirstRender || (hasNewMessages && (isNearBottomRef.current || lastIsMine))) {
      container.scrollTop = container.scrollHeight
    }
  }, [messages, loggedUserId])

  const handleScroll = () => {
    const container = containerRef.current
    if (!container) return
    isNearBottomRef.current =
      container.scrollHeight - container.scrollTop - container.clientHeight < STICKY_THRESHOLD
  }

  if (messages.length === 0) {
    return (
      <div className={styles.messagesEmpty}>
        <p>Aucun message pour le moment. Dites bonjour à {correspondentName} !</p>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className={styles.messages}
      onScroll={handleScroll}
      role="log"
      aria-label={`Messages avec ${correspondentName}`}
      tabIndex={0}
    >
      {days.map((day) => (
        <Fragment key={day.label}>
          <h3 className={styles.daySeparator}>{day.label}</h3>
          <ol className={styles.messageGroup}>
            {day.messages.map((message, index) => {
              const isMine = message.authorId === loggedUserId
              const previous = day.messages[index - 1]
              const showAuthor = !isMine && previous?.authorId !== message.authorId
              return (
                <MessageBubble
                  key={message.clientId}
                  message={message}
                  isMine={isMine}
                  authorName={showAuthor ? correspondentName : undefined}
                  onRetry={onRetry}
                  onDiscard={onDiscard}
                />
              )
            })}
          </ol>
        </Fragment>
      ))}
    </div>
  )
}
