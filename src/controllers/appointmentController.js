import { Appointment } from '../models/Appointment.js'
import { serializeAppointment } from '../utils/serializers.js'
import { cancelBooking, createBooking, rescheduleBooking, updateBookingStatus } from '../services/bookingService.js'

export async function listAppointments(request, response) {
  const filter = request.user.role === 'doctor' ? {} : { userId: request.user._id }
  const appointments = await Appointment.find(filter).sort({ createdAt: -1 }).lean()
  response.json({ data: appointments.map(serializeAppointment) })
}

export async function createAppointment(request, response) {
  const appointment = await createBooking(request.body || {}, request.user._id)
  response.status(201).json({ data: serializeAppointment(appointment) })
}

export async function rescheduleAppointment(request, response) {
  const appointment = await rescheduleBooking(request.params.id, request.body || {}, request.user._id)
  response.json({ data: serializeAppointment(appointment) })
}

export async function cancelAppointment(request, response) {
  const appointment = await cancelBooking(request.params.id, request.user._id)
  response.json({ data: serializeAppointment(appointment) })
}

export async function updateAppointmentStatus(request, response) {
  const appointment = await updateBookingStatus(request.params.id, request.body?.status, request.user)
  response.json({ data: serializeAppointment(appointment) })
}
