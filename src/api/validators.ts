import type { Conversation } from '../types/conversation'
import type { Message } from '../types/message'
import type { User } from '../types/user'
import type { Validator } from './client'

/*
 * Small hand-written type guards (no schema library needed for 3 models).
 * They protect the UI from a malformed / unexpected API answer: instead of
 * crashing deep inside a component, the request fails with a clear error.
 */

type Shape = Record<string, unknown>

const isObject = (value: unknown): value is Shape =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isInt = (value: unknown): value is number => Number.isSafeInteger(value)
const isString = (value: unknown): value is string => typeof value === 'string'

export const isConversation = (value: unknown): value is Conversation =>
  isObject(value) &&
  isInt(value.id) &&
  isInt(value.senderId) &&
  isString(value.senderNickname) &&
  isInt(value.recipientId) &&
  isString(value.recipientNickname) &&
  isInt(value.lastMessageTimestamp)

export const isMessage = (value: unknown): value is Message =>
  isObject(value) &&
  isInt(value.id) &&
  isInt(value.conversationId) &&
  isInt(value.authorId) &&
  isInt(value.timestamp) &&
  isString(value.body)

export const isUser = (value: unknown): value is User =>
  isObject(value) && isInt(value.id) && isString(value.nickname)

export const hasId = (value: unknown): value is { id: number } =>
  isObject(value) && isInt(value.id)

export const arrayOf =
  <T>(guard: Validator<T>): Validator<T[]> =>
  (value: unknown): value is T[] =>
    Array.isArray(value) && value.every(guard)
