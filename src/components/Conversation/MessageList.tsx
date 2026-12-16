import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react'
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

/**
 * Only the most recent messages are rendered; older ones are revealed on demand.
 * Keeps rendering fast for conversations with thousands of messages, without a
 * virtualization library. (The real fix is API pagination, see README.)
 */
export const MESSAGES_PAGE_SIZE = 50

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
  const [visibleCount, setVisibleCount] = useState(MESSAGES_PAGE_SIZE)
  // Distance from the bottom to restore after revealing older messages.
  const restoreFromBottomRef = useRef<number | null>(null)
  // Messages present when the conversation opened: they don't play the enter animation.
  const initialIdsRef = useRef<Set<string> | null>(null)
  if (initialIdsRef.current === null) {
    initialIdsRef.current = new Set(messages.map((message) => message.clientId))
  }

  const hiddenCount = Math.max(0, messages.length - visibleCount)
  const visibleMessages = useMemo(
    () => (hiddenCount > 0 ? messages.slice(hiddenCount) : messages),
    [messages, hiddenCount],
  )

  // Group messages by calendar day for the separators.
  const days = useMemo(() => {
    const groups: { label: string; messages: UiMessage[] }[] = []
    for (const message of visibleMessages) {
      const label = formatDay(message.timestamp)
      const last = groups[groups.length - 1]
      if (last?.label === label) last.messages.push(message)
      else groups.push({ label, messages: [message] })
    }
    return groups
  }, [visibleMessages])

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

  // Older messages are inserted above: keep what the user was looking at in place.
  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container || restoreFromBottomRef.current === null) return
    container.scrollTop = container.scrollHeight - restoreFromBottomRef.current
    restoreFromBottomRef.current = null
  }, [visibleCount])

  const showEarlier = () => {
    const container = containerRef.current
    if (container) restoreFromBottomRef.current = container.scrollHeight - container.scrollTop
    setVisibleCount((count) => count + MESSAGES_PAGE_SIZE)
  }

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
      {hiddenCount > 0 && (
        <button type="button" className={styles.showEarlier} onClick={showEarlier}>
          Afficher les messages précédents ({hiddenCount})
        </button>
      )}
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
                  isNew={!initialIdsRef.current?.has(message.clientId)}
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
