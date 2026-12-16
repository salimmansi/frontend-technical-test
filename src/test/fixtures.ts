import type { Conversation } from '../types/conversation'
import type { Message } from '../types/message'

/** Shared test data (logged user is id 1, as in getLoggedUserId). */
export const conversations: Conversation[] = [
  {
    id: 1,
    recipientId: 2,
    recipientNickname: 'Jeremie',
    senderId: 1,
    senderNickname: 'Thibaut',
    lastMessageTimestamp: 1625637849,
  },
  {
    id: 2,
    recipientId: 3,
    recipientNickname: 'Patrick',
    senderId: 1,
    senderNickname: 'Thibaut',
    lastMessageTimestamp: 1620284667,
  },
  {
    id: 3,
    recipientId: 1,
    recipientNickname: 'Thibaut',
    senderId: 4,
    senderNickname: 'Elodie',
    lastMessageTimestamp: 1625648667,
  },
]

export const messages: Message[] = [
  { id: 1, conversationId: 1, timestamp: 1625637849, authorId: 1, body: 'Premier message' },
  { id: 2, conversationId: 1, timestamp: 1625637867, authorId: 1, body: 'Second message' },
  { id: 3, conversationId: 1, timestamp: 1625648667, authorId: 2, body: 'Troisième message' },
]
