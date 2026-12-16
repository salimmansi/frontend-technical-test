import type { Conversation } from '../types/conversation'
import type { Message, NewMessagePayload } from '../types/message'
import { idSegment, request } from './client'
import { arrayOf, hasId, isMessage } from './validators'

/** async: an invalid id becomes a rejected promise, never a synchronous throw. */
export const getMessages = async (conversationId: Conversation['id'], signal?: AbortSignal) =>
  request(`/messages/${idSegment(conversationId)}`, {
    signal,
    validate: arrayOf(isMessage),
  })

/**
 * Sends a message. Never retried automatically (non-idempotent):
 * the UI lets the user retry explicitly instead, to avoid duplicates.
 */
export const postMessage = async (
  payload: NewMessagePayload,
  signal?: AbortSignal,
): Promise<Message> => {
  const { id } = await request(`/messages/${idSegment(payload.conversationId)}`, {
    method: 'POST',
    body: payload,
    signal,
    validate: hasId,
  })
  return { ...payload, id }
}
