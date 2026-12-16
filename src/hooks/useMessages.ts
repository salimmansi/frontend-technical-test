import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../api/client'
import { getMessages, postMessage } from '../api/messages'
import type { Conversation } from '../types/conversation'
import type { Message, UiMessage } from '../types/message'
import type { User } from '../types/user'
import { nowInSeconds } from '../utils/formatDate'
import { onReconnect } from './useOnlineStatus'

/** How often we look for new messages while the tab is visible. */
export const POLL_INTERVAL_MS = 10_000

/** Consecutive failed polls before warning the user that the connection is unstable. */
export const UNSTABLE_AFTER_FAILED_POLLS = 3

export type MessagesStatus = 'loading' | 'success' | 'error'

interface UseMessagesOptions {
  conversationId: Conversation['id']
  authorId: User['id']
  /** Called once a message is confirmed by the server (to re-sort the list). */
  onMessageSent?: (message: Message) => void
}

const toUiMessage = (message: Message): UiMessage => ({
  ...message,
  clientId: `server-${message.id}`,
  status: 'sent',
})

const toError = (error: unknown) =>
  error instanceof ApiError ? error : new ApiError('network', 'Unknown error')

const byDate = (a: UiMessage, b: UiMessage) =>
  a.timestamp - b.timestamp || (a.id ?? Infinity) - (b.id ?? Infinity)

/**
 * Merges a fresh server list with what is on screen:
 *  - server messages are the source of truth
 *  - local messages already confirmed but missing from the server answer are kept
 *    (the poll request may have started before our POST finished)
 *  - pending / failed messages are kept so the user never loses what they typed
 */
const merge = (current: UiMessage[], fromServer: Message[]): UiMessage[] => {
  const serverIds = new Set(fromServer.map(({ id }) => id))
  const localOnly = current.filter(
    (message) => message.status !== 'sent' || (message.id !== null && !serverIds.has(message.id)),
  )
  return [...fromServer.map(toUiMessage), ...localOnly].sort(byDate)
}

const isSameMessage = (a: UiMessage, b: UiMessage) =>
  a.clientId === b.clientId &&
  a.id === b.id &&
  a.status === b.status &&
  a.body === b.body &&
  a.timestamp === b.timestamp

/**
 * Keeps the previous array when nothing changed: React then skips the re-render.
 * Without this, every poll (every 10s) would re-render the whole conversation.
 */
const keepIfUnchanged = (current: UiMessage[], next: UiMessage[]) =>
  current.length === next.length && current.every((message, i) => isSameMessage(message, next[i]))
    ? current
    : next

let clientIdCounter = 0

export function useMessages({ conversationId, authorId, onMessageSent }: UseMessagesOptions) {
  const [status, setStatus] = useState<MessagesStatus>('loading')
  const [messages, setMessages] = useState<UiMessage[]>([])
  const [error, setError] = useState<ApiError | null>(null)
  const [failedPolls, setFailedPolls] = useState(0)
  // Read the latest messages without making callbacks depend on them.
  const messagesRef = useRef(messages)
  messagesRef.current = messages
  const statusRef = useRef(status)
  statusRef.current = status

  const controllerRef = useRef<AbortController | null>(null)
  // Keep the latest callback without re-creating send() at every render.
  const onMessageSentRef = useRef(onMessageSent)
  onMessageSentRef.current = onMessageSent

  /** silent = background refresh: no loading state, errors are ignored. */
  const fetchMessages = useCallback(
    async (silent: boolean) => {
      controllerRef.current?.abort()
      const controller = new AbortController()
      controllerRef.current = controller

      if (!silent) {
        setStatus('loading')
        setError(null)
      }

      try {
        const data = await getMessages(conversationId, controller.signal)
        setMessages((current) => keepIfUnchanged(current, merge(current, data)))
        setStatus('success')
        setError(null)
        setFailedPolls(0)
      } catch (err) {
        const apiError = toError(err)
        if (apiError.kind === 'aborted') return
        if (silent) {
          // Background refresh: keep the messages on screen, just count the failure.
          setFailedPolls((count) => count + 1)
          return
        }
        setError(apiError)
        setStatus('error')
      }
    },
    [conversationId],
  )

  // Initial load + cancellation on unmount / conversation change.
  useEffect(() => {
    fetchMessages(false)
    return () => controllerRef.current?.abort()
  }, [fetchMessages])

  // Polling, paused while the tab is hidden (saves battery, data and server load).
  useEffect(() => {
    if (status !== 'success') return

    const pollIfVisible = () => {
      if (document.visibilityState === 'visible') fetchMessages(true)
    }
    const interval = setInterval(pollIfVisible, POLL_INTERVAL_MS)
    document.addEventListener('visibilitychange', pollIfVisible)

    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', pollIfVisible)
    }
  }, [status, fetchMessages])

  // Back online: refresh (with a loader only if nothing is displayed yet).
  useEffect(
    () => onReconnect(() => fetchMessages(statusRef.current === 'success')),
    [fetchMessages],
  )

  const deliver = useCallback(async (pending: UiMessage) => {
    try {
      const saved = await postMessage({
        conversationId: pending.conversationId,
        authorId: pending.authorId,
        timestamp: pending.timestamp,
        body: pending.body,
      })
      setMessages((current) =>
        current.map((message) =>
          message.clientId === pending.clientId
            ? { ...saved, clientId: pending.clientId, status: 'sent' }
            : message,
        ),
      )
      onMessageSentRef.current?.(saved)
    } catch {
      setMessages((current) =>
        current.map((message) =>
          message.clientId === pending.clientId ? { ...message, status: 'failed' } : message,
        ),
      )
    }
  }, [])

  /** Optimistic send: the message is displayed immediately, then confirmed. */
  const send = useCallback(
    (body: string) => {
      const pending: UiMessage = {
        id: null,
        clientId: `local-${++clientIdCounter}`,
        conversationId,
        authorId,
        timestamp: nowInSeconds(),
        body,
        status: 'sending',
      }
      setMessages((current) => [...current, pending])
      return deliver(pending)
    },
    [conversationId, authorId, deliver],
  )

  /**
   * Explicit retry of a failed message (never automatic: avoids duplicates).
   * Stable identity (no dependency on `messages`): otherwise every new message
   * would create a new function and re-render every memoized MessageBubble.
   */
  const retry = useCallback(
    (clientId: string) => {
      const failed = messagesRef.current.find(
        (message) => message.clientId === clientId && message.status === 'failed',
      )
      if (!failed) return Promise.resolve()
      const pending: UiMessage = { ...failed, status: 'sending' }
      setMessages((current) =>
        current.map((message) => (message.clientId === clientId ? pending : message)),
      )
      return deliver(pending)
    },
    [deliver],
  )

  /** Removes a failed message the user doesn't want to send anymore. */
  const discard = useCallback((clientId: string) => {
    setMessages((current) =>
      current.filter((message) => !(message.clientId === clientId && message.status === 'failed')),
    )
  }, [])

  const reload = useCallback(() => fetchMessages(false), [fetchMessages])

  const isConnectionUnstable = failedPolls >= UNSTABLE_AFTER_FAILED_POLLS

  return { status, messages, error, isConnectionUnstable, send, retry, discard, reload }
}
