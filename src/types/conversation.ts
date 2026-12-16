export interface Conversation {
  id: number
  recipientId: number
  recipientNickname: string
  senderId: number
  senderNickname: string,
  /** Unix timestamp in SECONDS */
  lastMessageTimestamp: number,
}

/**
 * Body sent to POST /conversations/:userId.
 * The swagger only documents `recipientId`, but the mock API stores the body
 * as-is: without the other fields the conversation would be unusable.
 */
export type NewConversationPayload = Omit<Conversation, 'id'>
