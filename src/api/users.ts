import type { User } from '../types/user'
import { ApiError, idSegment, request } from './client'
import { arrayOf, isUser } from './validators'

export const getUsers = async (signal?: AbortSignal) =>
  request('/users', { signal, validate: arrayOf(isUser) })

/** The mock API answers an array (json-server filter) instead of an object: unwrap it. */
export const getUser = async (userId: User['id'], signal?: AbortSignal): Promise<User> => {
  const users = await request(`/user/${idSegment(userId)}`, {
    signal,
    validate: arrayOf(isUser),
  })
  const user = users[0]
  if (!user) throw new ApiError('http', 'User not found', 404)
  return user
}
