export const MESSAGE_MAX_LENGTH = 1000

export type MessageValidation =
  | { ok: true; value: string }
  | { ok: false; error: string }

/**
 * Client-side guard before sending a message.
 * (The server must validate too: client checks are for UX, not security.)
 *  - trims surrounding whitespace
 *  - removes invisible control characters (keeps line breaks and tabs)
 *  - rejects empty / too long messages
 * XSS is not handled here: React escapes text content when rendering,
 * and the app never uses dangerouslySetInnerHTML.
 */
export const validateMessage = (raw: string): MessageValidation => {
  // eslint-disable-next-line no-control-regex
  const value = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()

  if (value.length === 0) {
    return { ok: false, error: 'Le message ne peut pas être vide.' }
  }
  if (value.length > MESSAGE_MAX_LENGTH) {
    return {
      ok: false,
      error: `Le message ne peut pas dépasser ${MESSAGE_MAX_LENGTH} caractères.`,
    }
  }
  return { ok: true, value }
}
