import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ApiError } from '../api/client'
import { createConversation as postConversation, getConversations } from '../api/conversations'
import { onReconnect } from '../hooks/useOnlineStatus'
import type { Conversation } from '../types/conversation'
import type { User } from '../types/user'
import { nowInSeconds } from '../utils/formatDate'

/*
 * Holds the conversation list for the whole app.
 * Mounted once in _app so the list is fetched once and survives navigation
 * between conversations (the sidebar must not reload on every click).
 */

export type ConversationsStatus = 'loading' | 'success' | 'error'

export interface ConversationsContextValue {
  /**
   * 'error' only when there is nothing to show. If a refresh fails while
   * conversations are already displayed, status stays 'success' and `error`
   * is set: the UI keeps the (possibly stale) list and shows a warning.
   */
  status: ConversationsStatus
  conversations: Conversation[]
  error: ApiError | null
  /** Fetch the list again (retry button, pull to refresh...). */
  reload: () => void
  /** Insert or replace a conversation (used when creating one). */
  upsertConversation: (conversation: Conversation) => void
  /**
   * Update lastMessageTimestamp locally after sending a message:
   * the mock API does not do it, and the list must re-sort immediately.
   */
  touchConversation: (id: Conversation['id'], timestamp: number) => void
  /**
   * Creates a conversation between the logged user and `recipient`, adds it to
   * the list and returns it. Never retried automatically (non-idempotent).
   */
  createConversation: (
    sender: Pick<User, 'id' | 'nickname'>,
    recipient: Pick<User, 'id' | 'nickname'>,
  ) => Promise<Conversation>
}

const ConversationsContext = createContext<ConversationsContextValue | null>(null)

interface ProviderProps {
  userId: User['id']
  children: ReactNode
}

export function ConversationsProvider({ userId, children }: ProviderProps) {
  const [status, setStatus] = useState<ConversationsStatus>('loading')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [error, setError] = useState<ApiError | null>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const hasDataRef = useRef(false)

  const load = useCallback(() => {
    // Cancel a previous in-flight request so an old answer can't overwrite a newer one.
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    // Never replace data already on screen by a loader.
    if (!hasDataRef.current) setStatus('loading')
    setError(null)

    getConversations(userId, controller.signal)
      .then((data) => {
        hasDataRef.current = true
        setConversations(data)
        setStatus('success')
      })
      .catch((err: unknown) => {
        const apiError = err instanceof ApiError ? err : new ApiError('network', 'Unknown error')
        if (apiError.kind === 'aborted') return
        setError(apiError)
        // Never replace data already on screen by an error.
        if (!hasDataRef.current) setStatus('error')
      })
  }, [userId])

  useEffect(() => {
    load()
    return () => controllerRef.current?.abort()
  }, [load])

  // Back online: refresh automatically, the user shouldn't have to think about it.
  useEffect(() => onReconnect(load), [load])

  const upsertConversation = useCallback((conversation: Conversation) => {
    setConversations((current) => [
      conversation,
      ...current.filter(({ id }) => id !== conversation.id),
    ])
  }, [])

  const touchConversation = useCallback((id: Conversation['id'], timestamp: number) => {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === id && conversation.lastMessageTimestamp < timestamp
          ? { ...conversation, lastMessageTimestamp: timestamp }
          : conversation,
      ),
    )
  }, [])

  const createConversation = useCallback(
    async (sender: Pick<User, 'id' | 'nickname'>, recipient: Pick<User, 'id' | 'nickname'>) => {
      const conversation = await postConversation({
        senderId: sender.id,
        senderNickname: sender.nickname,
        recipientId: recipient.id,
        recipientNickname: recipient.nickname,
        lastMessageTimestamp: nowInSeconds(),
      })
      upsertConversation(conversation)
      return conversation
    },
    [upsertConversation],
  )

  const value = useMemo(
    () => ({
      status,
      conversations,
      error,
      reload: load,
      upsertConversation,
      touchConversation,
      createConversation,
    }),
    [status, conversations, error, load, upsertConversation, touchConversation, createConversation],
  )

  return <ConversationsContext.Provider value={value}>{children}</ConversationsContext.Provider>
}

export function useConversations(): ConversationsContextValue {
  const context = useContext(ConversationsContext)
  if (!context) {
    throw new Error('useConversations must be used inside <ConversationsProvider>')
  }
  return context
}
