/** Local calendar date as `YYYY-MM-DD` (not UTC, so it matches what the user sees). */
export function localIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = parseIsoDate(isoDate)
  return localIsoDate(new Date(y, m - 1, d + days))
}

/** A `YYYY-MM-DD` date as local midnight, for formatting and weekdays. */
export function fromIsoDate(isoDate: string): Date {
  const [y, m, d] = parseIsoDate(isoDate)
  return new Date(y, m - 1, d)
}

function parseIsoDate(isoDate: string): [number, number, number] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) throw new Error(`Not a YYYY-MM-DD date: "${isoDate}"`)
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}
