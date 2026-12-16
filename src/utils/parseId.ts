/**
 * Turns a raw route param (?id=...) into a safe positive integer, or null.
 * Guards against URLs like /conversations/abc, /conversations/-1 or /conversations/1e9999.
 */
export const parseId = (raw: string | string[] | undefined): number | null => {
  if (typeof raw !== 'string' || !/^\d{1,15}$/.test(raw)) return null
  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}
