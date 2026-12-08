import { randomUUID } from 'node:crypto'
import { Appointment } from '../models/Appointment.js'
import { Doctor } from '../models/Doctor.js'
import { QueueState } from '../models/QueueState.js'
import { ApiError } from '../utils/ApiError.js'
import { assertFutureSlot, parseVisitDate } from '../utils/dateTime.js'

export const validPhone = (phone) => typeof phone === 'string' && /^[6-9]\d{9}$/.test(phone)

export async function findDoctor(slug) {
  const doctor = await Doctor.findOne({ slug }).lean()
  if (!doctor) throw new ApiError(404, 'Doctor not found.')
  return doctor
}

export function validateVisit(doctor, { date, slot, type }) {
  const parsedDate = parseVisitDate(date)
  if (!doctor.days.includes(parsedDate.getUTCDay())) throw new ApiError(400, 'This doctor is not available on the chosen day.')
  if (!doctor.slots.includes(slot)) throw new ApiError(400, 'Choose one of the doctor’s listed time slots.')
  if (!doctor.types.includes(type)) throw new ApiError(400, 'This consultation type is unavailable for the doctor.')
  assertFutureSlot(date, slot)
}

export function validatePatient({ patientName, phone, age, reason }) {
  const name = typeof patientName === 'string' ? patientName.trim() : ''
  const visitReason = typeof reason === 'string' ? reason.trim() : ''
  if (name.length < 2 || name.length > 80) throw new ApiError(400, 'Patient name must be 2–80 characters.')
  if (!validPhone(phone)) throw new ApiError(400, 'Enter a valid 10-digit Indian mobile number.')
  if (!Number.isInteger(Number(age)) || Number(age) < 1 || Number(age) > 120) throw new ApiError(400, 'Enter a valid age.')
  if (visitReason.length < 5 || visitReason.length > 500) throw new ApiError(400, 'Reason for visit must be 5–500 characters.')
  return { patientName: name, phone, age: Number(age), reason: visitReason }
}

export async function assertSlotFree(doctorId, date, slot, excludeReference) {
  const query = { doctorId, date, slot, status: 'Confirmed' }
  if (excludeReference) query.reference = { $ne: excludeReference }
  if (await Appointment.exists(query)) throw new ApiError(409, 'This appointment slot has already been booked.')
}

async function issueQueueToken(doctorId, date) {
  const state = await QueueState.findOneAndUpdate(
    { doctorId, date },
    { $inc: { nextToken: 1 }, $setOnInsert: { currentServing: 0 } },
    { new: true, upsert: true, setDefaultsOnInsert: false },
  )
  return state.nextToken
}

export async function createBooking(payload, userId) {
  if (typeof payload.doctorId !== 'string' || !/^[a-z0-9-]+$/.test(payload.doctorId)) throw new ApiError(400, 'Choose a valid doctor.')
  const doctor = await findDoctor(payload.doctorId)
  validateVisit(doctor, payload)
  const patient = validatePatient(payload)
  await assertSlotFree(doctor.slug, payload.date, payload.slot)
  const queueToken = await issueQueueToken(doctor.slug, payload.date)
  return Appointment.create({
    userId,
    reference: `CF${randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()}`,
    doctorId: doctor.slug,
    date: payload.date,
    slot: payload.slot,
    type: payload.type,
    ...patient,
    queueToken,
  })
}

export const VALID_APPOINTMENT_STATUSES = ['Confirmed', 'Visited', 'Cancelled']

export async function getPatientAppointment(reference, userId) {
  const appointment = await Appointment.findOne({ reference, userId })
  if (!appointment) throw new ApiError(404, 'Appointment not found for this account.')
  return appointment
}

export async function getAppointmentForUser(reference, user) {
  const filter = user?.role === 'doctor' ? { reference } : { reference, userId: user._id }
  const appointment = await Appointment.findOne(filter)
  if (!appointment) throw new ApiError(404, 'Appointment not found for this account.')
  return appointment
}

export async function rescheduleBooking(reference, payload, userId) {
  const appointment = await getPatientAppointment(reference, userId)
  if (appointment.status !== 'Confirmed') throw new ApiError(409, 'Only confirmed appointments can be rescheduled.')
  const doctor = await findDoctor(appointment.doctorId)
  const type = payload.type || appointment.type
  validateVisit(doctor, { date: payload.date, slot: payload.slot, type })
  await assertSlotFree(doctor.slug, payload.date, payload.slot, reference)
  if (appointment.date !== payload.date) appointment.queueToken = await issueQueueToken(doctor.slug, payload.date)
  appointment.date = payload.date
  appointment.slot = payload.slot
  appointment.type = type
  await appointment.save()
  return appointment
}

export async function cancelBooking(reference, userId) {
  const appointment = await getPatientAppointment(reference, userId)
  if (appointment.status !== 'Confirmed') throw new ApiError(409, 'Only confirmed appointments can be cancelled.')
  appointment.status = 'Cancelled'
  await appointment.save()
  return appointment
}

export async function updateBookingStatus(reference, status, user) {
  if (user?.role !== 'doctor') throw new ApiError(403, 'Only doctors can update appointment status.')
  if (!VALID_APPOINTMENT_STATUSES.includes(status)) throw new ApiError(400, 'Choose Confirmed, Visited, or Cancelled.')
  const appointment = await Appointment.findOne({ reference })
  if (!appointment) throw new ApiError(404, 'Appointment not found.')
  if (status === 'Confirmed' && appointment.status !== 'Confirmed') {
    await assertSlotFree(appointment.doctorId, appointment.date, appointment.slot, reference)
  }
  appointment.status = status
  await appointment.save()
  return appointment
}
