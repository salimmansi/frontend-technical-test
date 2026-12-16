import type { Conversation, NewConversationPayload } from '../types/conversation'
import type { User } from '../types/user'
import { idSegment, request } from './client'
import { arrayOf, hasId, isConversation } from './validators'

/** All conversations where the user is either sender or recipient. */
/** async: an invalid id becomes a rejected promise, never a synchronous throw. */
export const getConversations = async (userId: User['id'], signal?: AbortSignal) =>
  request(`/conversations/${idSegment(userId)}`, {
    signal,
    validate: arrayOf(isConversation),
  })

/**
 * Creates a conversation and returns it complete.
 * The full payload is sent because the mock API stores the body as-is.
 */
export const createConversation = async (
  payload: NewConversationPayload,
  signal?: AbortSignal,
): Promise<Conversation> => {
  const { id } = await request(`/conversations/${idSegment(payload.senderId)}`, {
    method: 'POST',
    body: payload,
    signal,
    validate: hasId,
  })
  return { ...payload, id }
}
