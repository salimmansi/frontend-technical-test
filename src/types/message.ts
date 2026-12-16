export interface Message {
  id: number
  conversationId: number
  authorId: number
  /** Unix timestamp in SECONDS (the swagger says string, the API returns a number) */
  timestamp: number
  body: string
}

/**
 * Body sent to POST /messages/:conversationId.
 * The mock API does not derive conversationId/authorId from the URL,
 * so the client must send them explicitly or the message is orphaned.
 */
export type NewMessagePayload = Omit<Message, 'id'>

export type MessageStatus = 'sent' | 'sending' | 'failed'

/**
 * A message as displayed by the UI. Optimistic messages exist before the
 * server gave them an id, so they are identified by a stable `clientId`
 * (also used as React key: the bubble doesn't re-mount once confirmed).
 */
export interface UiMessage extends Omit<Message, 'id'> {
  id: Message['id'] | null
  clientId: string
  status: MessageStatus
}
