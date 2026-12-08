import { ApiError } from './ApiError.js'

const INDIA_TIME_ZONE = 'Asia/Kolkata'
const datePattern = /^\d{4}-\d{2}-\d{2}$/
const slotPattern = /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/

export function todayInIndia(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: INDIA_TIME_ZONE,
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now)
  const part = (type) => parts.find((item) => item.type === type)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

export function parseVisitDate(date) {
  if (typeof date !== 'string' || !datePattern.test(date)) throw new ApiError(400, 'Use a valid date in YYYY-MM-DD format.')
  const [year, month, day] = date.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  if (parsed.toISOString().slice(0, 10) !== date) throw new ApiError(400, 'Choose a valid calendar date.')
  return parsed
}

export function visitTimestamp(date, slot) {
  parseVisitDate(date)
  if (typeof slot !== 'string' || !slotPattern.test(slot)) throw new ApiError(400, 'Choose a valid time slot.')
  const [time, meridiem] = slot.split(' ')
  const [hour, minute] = time.split(':').map(Number)
  const hour24 = (hour % 12) + (meridiem === 'PM' ? 12 : 0)
  const [year, month, day] = date.split('-').map(Number)
  return Date.UTC(year, month - 1, day, hour24 - 5, minute - 30)
}

export function assertFutureSlot(date, slot, now = Date.now()) {
  if (visitTimestamp(date, slot) <= now) throw new ApiError(400, 'Choose a future appointment slot.')
}
