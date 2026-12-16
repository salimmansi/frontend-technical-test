import { API_BASE_URL } from '../client'
import { createConversation, getConversations } from '../conversations'
import { getMessages, postMessage } from '../messages'
import { getUser, getUsers } from '../users'
import { conversations, messages } from '../../test/fixtures'

/*
 * The endpoint modules are mocked in component tests: here we check the real
 * thing (URL, method, body) against a fake fetch, including the workarounds for
 * the mock API quirks (full POST bodies, /user/:id answering an array).
 */

const fetchMock = jest.fn()
const ok = (data: unknown) => ({ ok: true, status: 200, json: async () => data }) as Response

beforeEach(() => {
  fetchMock.mockReset()
  global.fetch = fetchMock
})

const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1)!
  return { url, method: init.method, body: init.body ? JSON.parse(init.body) : undefined }
}

describe('API endpoints', () => {
  it('getConversations hits /conversations/:userId', async () => {
    fetchMock.mockResolvedValue(ok(conversations))

    await expect(getConversations(1)).resolves.toEqual(conversations)
    expect(lastCall()).toMatchObject({ url: `${API_BASE_URL}/conversations/1`, method: 'GET' })
  })

  it('createConversation posts the full conversation and returns it with its id', async () => {
    fetchMock.mockResolvedValue(ok({ id: 9 }))
    const payload = {
      senderId: 1,
      senderNickname: 'Thibaut',
      recipientId: 5,
      recipientNickname: 'Camille',
      lastMessageTimestamp: 1700000000,
    }

    await expect(createConversation(payload)).resolves.toEqual({ ...payload, id: 9 })
    expect(lastCall()).toEqual({ url: `${API_BASE_URL}/conversations/1`, method: 'POST', body: payload })
  })

  it('getMessages hits /messages/:conversationId', async () => {
    fetchMock.mockResolvedValue(ok(messages))

    await expect(getMessages(3)).resolves.toEqual(messages)
    expect(lastCall().url).toBe(`${API_BASE_URL}/messages/3`)
  })

  it('postMessage sends conversationId and authorId in the body (mock API quirk)', async () => {
    fetchMock.mockResolvedValue(ok({ id: 12, body: 'hi' }))
    const payload = { conversationId: 3, authorId: 1, timestamp: 1700000000, body: 'hi' }

    await expect(postMessage(payload)).resolves.toEqual({ ...payload, id: 12 })
    expect(lastCall()).toEqual({ url: `${API_BASE_URL}/messages/3`, method: 'POST', body: payload })
  })

  it('getUsers returns all users', async () => {
    const users = [{ id: 1, nickname: 'Thibaut', token: 'x' }]
    fetchMock.mockResolvedValue(ok(users))

    await expect(getUsers()).resolves.toEqual(users)
    expect(lastCall().url).toBe(`${API_BASE_URL}/users`)
  })

  it('getUser unwraps the array returned by the API', async () => {
    fetchMock.mockResolvedValue(ok([{ id: 2, nickname: 'Jeremie', token: 'x' }]))

    await expect(getUser(2)).resolves.toEqual({ id: 2, nickname: 'Jeremie', token: 'x' })
    expect(lastCall().url).toBe(`${API_BASE_URL}/user/2`)
  })

  it('getUser fails with a 404 error when the user does not exist', async () => {
    fetchMock.mockResolvedValue(ok([]))

    await expect(getUser(99)).rejects.toMatchObject({ kind: 'http', status: 404 })
  })

  it('refuses to build a URL from an invalid id (no request sent)', async () => {
    await expect(getMessages(-1)).rejects.toMatchObject({ kind: 'invalid-response' })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
