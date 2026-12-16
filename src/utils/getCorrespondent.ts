import type { Conversation } from '../types/conversation'
import type { User } from '../types/user'

export interface Correspondent {
  id: User['id']
  nickname: User['nickname']
}

/**
 * A conversation stores a "sender" and a "recipient", but the logged user can be
 * either of them. The UI always wants "the other person".
 */
export const getCorrespondent = (
  conversation: Conversation,
  loggedUserId: User['id'],
): Correspondent =>
  conversation.senderId === loggedUserId
    ? { id: conversation.recipientId, nickname: conversation.recipientNickname }
    : { id: conversation.senderId, nickname: conversation.senderNickname }
