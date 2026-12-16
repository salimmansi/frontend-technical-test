import { parseId } from '../parseId'

describe('parseId', () => {
  it('parses a positive integer', () => {
    expect(parseId('12')).toBe(12)
  })

  it.each([undefined, '', '0', '-1', '1.5', 'abc', '1e3', ' 1', ['1'], '9999999999999999'])(
    'rejects %p',
    (raw) => {
      expect(parseId(raw)).toBeNull()
    },
  )
})
