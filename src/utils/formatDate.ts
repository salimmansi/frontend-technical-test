/*
 * Date helpers. The API timestamps are in SECONDS, JS dates in milliseconds:
 * the conversion lives here and nowhere else.
 * `now` is injectable so the functions are pure and easy to test.
 */

const LOCALE = 'fr-FR'

export const toDate = (timestampInSeconds: number) => new Date(timestampInSeconds * 1000)

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()

const DAY_MS = 24 * 60 * 60 * 1000

/** Days between two dates, ignoring hours (calendar days). */
const calendarDaysBetween = (from: Date, to: Date) =>
  Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS)

/** "14:45" */
export const formatTime = (timestamp: number) =>
  toDate(timestamp).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })

/**
 * Short date for the conversation list:
 *  today -> "14:45", yesterday -> "Hier", this year -> "24 avr.", older -> "24 avr. 2021"
 */
export const formatShortDate = (timestamp: number, now: Date = new Date()) => {
  const date = toDate(timestamp)
  const days = calendarDaysBetween(date, now)

  if (days === 0) return formatTime(timestamp)
  if (days === 1) return 'Hier'
  return date.toLocaleDateString(LOCALE, {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  })
}

/**
 * Longer label for the conversation header:
 *  "aujourd'hui à 14:45", "hier à 14:45", "le 24 avr. 2021 à 14:45"
 */
export const formatLongDate = (timestamp: number, now: Date = new Date()) => {
  const date = toDate(timestamp)
  const days = calendarDaysBetween(date, now)
  const time = formatTime(timestamp)

  if (days === 0) return `aujourd'hui à ${time}`
  if (days === 1) return `hier à ${time}`
  const day = date.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
  return `le ${day} à ${time}`
}

/**
 * Day label for the separators in a conversation:
 *  "Aujourd'hui", "Hier", "24 avr.", "24 avr. 2020"
 */
export const formatDay = (timestamp: number, now: Date = new Date()) => {
  const days = calendarDaysBetween(toDate(timestamp), now)
  if (days === 0) return "Aujourd'hui"
  if (days === 1) return 'Hier'
  return formatShortDate(timestamp, now)
}

/** Machine-readable value for <time dateTime="..."> (accessibility / SEO). */
export const toIsoString = (timestamp: number) => toDate(timestamp).toISOString()

/** Current time in seconds, the unit expected by the API. */
export const nowInSeconds = () => Math.floor(Date.now() / 1000)
