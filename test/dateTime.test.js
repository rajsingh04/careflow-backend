import test from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../src/utils/ApiError.js'
import { assertFutureSlot, parseVisitDate, todayInIndia, visitTimestamp } from '../src/utils/dateTime.js'
import { validatePatient, validateVisit } from '../src/services/bookingService.js'

const doctor = {
  days: [3],
  slots: ['09:30 AM'],
  types: ['In-clinic'],
}

test('uses Indian local date across the UTC date boundary', () => {
  assert.equal(todayInIndia(new Date('2026-11-16T20:00:00Z')), '2026-11-17')
  assert.equal(visitTimestamp('2026-11-18', '09:30 AM'), Date.parse('2026-11-18T04:00:00Z'))
})

test('rejects impossible dates and past appointment times', () => {
  assert.throws(() => parseVisitDate('2026-02-30'), ApiError)
  assert.throws(() => assertFutureSlot('2026-11-18', '09:30 AM', Date.parse('2026-11-18T04:00:01Z')), ApiError)
})

test('validates doctor availability and Indian patient details', () => {
  const nextWednesday = new Date()
  nextWednesday.setUTCDate(nextWednesday.getUTCDate() + ((3 - nextWednesday.getUTCDay() + 7) % 7) + 7)
  const availableDate = nextWednesday.toISOString().slice(0, 10)
  const unavailableDate = new Date(nextWednesday.getTime() + 86_400_000).toISOString().slice(0, 10)
  assert.doesNotThrow(() => validateVisit(doctor, { date: availableDate, slot: '09:30 AM', type: 'In-clinic' }))
  assert.throws(() => validateVisit(doctor, { date: unavailableDate, slot: '09:30 AM', type: 'In-clinic' }), ApiError)
  assert.throws(() => validatePatient({ patientName: 'Raj', phone: '1234567890', age: 23, reason: 'Routine checkup' }), ApiError)
  assert.equal(validatePatient({ patientName: ' Raj Singh ', phone: '9876543210', age: '23', reason: ' Routine checkup ' }).patientName, 'Raj Singh')
})
