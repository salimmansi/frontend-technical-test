import { MESSAGE_MAX_LENGTH, validateMessage } from '../validateMessage'

describe('validateMessage', () => {
  it('trims the message', () => {
    expect(validateMessage('  Bonjour  ')).toEqual({ ok: true, value: 'Bonjour' })
  })

  it('rejects empty or whitespace-only messages', () => {
    expect(validateMessage('   \n ').ok).toBe(false)
  })

  it('rejects messages that are too long', () => {
    expect(validateMessage('a'.repeat(MESSAGE_MAX_LENGTH + 1)).ok).toBe(false)
    expect(validateMessage('a'.repeat(MESSAGE_MAX_LENGTH)).ok).toBe(true)
  })

  it('strips invisible control characters but keeps line breaks', () => {
    expect(validateMessage('Bon\u0000jour\nça va ?')).toEqual({ ok: true, value: 'Bonjour\nça va ?' })
  })

  it('keeps HTML as plain text (React escapes it at render time)', () => {
    expect(validateMessage('<script>alert(1)</script>')).toEqual({
      ok: true,
      value: '<script>alert(1)</script>',
    })
  })
})
