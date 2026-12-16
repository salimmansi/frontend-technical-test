import { formatDay, formatLongDate, formatShortDate, formatTime, toIsoString } from '../formatDate'

// Dates are built in local time so the tests pass in any timezone.
const toSeconds = (date: Date) => Math.floor(date.getTime() / 1000)
const NOW = new Date(2021, 6, 7, 18, 0) // 7 July 2021, 18:00

describe('formatDate', () => {
  it('formats the time', () => {
    expect(formatTime(toSeconds(new Date(2021, 6, 7, 14, 45)))).toBe('14:45')
  })

  it('shows the time for today', () => {
    expect(formatShortDate(toSeconds(new Date(2021, 6, 7, 9, 5)), NOW)).toBe('09:05')
  })

  it('shows "Hier" for yesterday, even less than 24h ago', () => {
    expect(formatShortDate(toSeconds(new Date(2021, 6, 6, 23, 59)), NOW)).toBe('Hier')
  })

  it('shows day and month for this year', () => {
    expect(formatShortDate(toSeconds(new Date(2021, 3, 24, 10)), NOW)).toBe('24 avr.')
  })

  it('adds the year for older dates', () => {
    expect(formatShortDate(toSeconds(new Date(2020, 3, 24, 10)), NOW)).toBe('24 avr. 2020')
  })

  it('builds a long label for the header', () => {
    expect(formatLongDate(toSeconds(new Date(2021, 6, 7, 14, 45)), NOW)).toBe("aujourd'hui à 14:45")
    expect(formatLongDate(toSeconds(new Date(2021, 6, 6, 14, 45)), NOW)).toBe('hier à 14:45')
    expect(formatLongDate(toSeconds(new Date(2021, 3, 24, 14, 45)), NOW)).toBe(
      'le 24 avr. 2021 à 14:45',
    )
  })

  it('labels days for the message separators', () => {
    expect(formatDay(toSeconds(new Date(2021, 6, 7, 8)), NOW)).toBe("Aujourd'hui")
    expect(formatDay(toSeconds(new Date(2021, 6, 6, 8)), NOW)).toBe('Hier')
    expect(formatDay(toSeconds(new Date(2021, 3, 24, 8)), NOW)).toBe('24 avr.')
  })

  it('converts seconds (API) to an ISO string', () => {
    expect(toIsoString(0)).toBe('1970-01-01T00:00:00.000Z')
  })
})
