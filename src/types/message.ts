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
