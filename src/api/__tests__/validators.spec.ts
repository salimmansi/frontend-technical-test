import { arrayOf, hasId, isConversation, isMessage, isUser } from '../validators'

const conversation = {
  id: 1,
  recipientId: 2,
  recipientNickname: 'Jeremie',
  senderId: 1,
  senderNickname: 'Thibaut',
  lastMessageTimestamp: 1625637849,
}

describe('validators', () => {
  it('accepts a valid conversation and rejects a broken one', () => {
    expect(isConversation(conversation)).toBe(true)
    expect(isConversation({ ...conversation, recipientNickname: undefined })).toBe(false)
    expect(isConversation(null)).toBe(false)
  })

  it('accepts a valid message and rejects a string timestamp', () => {
    const message = { id: 1, conversationId: 1, authorId: 1, timestamp: 1, body: 'hi' }
    expect(isMessage(message)).toBe(true)
    expect(isMessage({ ...message, timestamp: '1' })).toBe(false)
  })

  it('validates users and ids', () => {
    expect(isUser({ id: 1, nickname: 'Thibaut', token: 'x' })).toBe(true)
    expect(isUser({ id: 1 })).toBe(false)
    expect(hasId({ id: 4 })).toBe(true)
    expect(hasId([])).toBe(false)
  })

  it('arrayOf validates every item', () => {
    const guard = arrayOf(isConversation)
    expect(guard([conversation, conversation])).toBe(true)
    expect(guard([conversation, {}])).toBe(false)
    expect(guard(conversation)).toBe(false)
  })
})
