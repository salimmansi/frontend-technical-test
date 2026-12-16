import { getCorrespondent } from '../getCorrespondent'

const conversation = {
  id: 3,
  recipientId: 1,
  recipientNickname: 'Thibaut',
  senderId: 4,
  senderNickname: 'Elodie',
  lastMessageTimestamp: 1625648667,
}

describe('getCorrespondent', () => {
  it('returns the sender when the logged user is the recipient', () => {
    expect(getCorrespondent(conversation, 1)).toEqual({ id: 4, nickname: 'Elodie' })
  })

  it('returns the recipient when the logged user is the sender', () => {
    expect(getCorrespondent(conversation, 4)).toEqual({ id: 1, nickname: 'Thibaut' })
  })
})
