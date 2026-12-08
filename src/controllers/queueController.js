import { QueueState } from '../models/QueueState.js'
import { getAppointmentForUser } from '../services/bookingService.js'
import { ApiError } from '../utils/ApiError.js'

function queueDetails(appointment, state) {
  const currentServing = state?.currentServing || 0
  const ahead = Math.max(0, appointment.queueToken - currentServing - 1)
  return {
    appointmentId: appointment.reference,
    doctorId: appointment.doctorId,
    date: appointment.date,
    currentServing,
    yourToken: appointment.queueToken,
    patientsAhead: ahead,
    estimatedWaitMinutes: ahead * 12,
    status: appointment.status === 'Cancelled'
      ? 'Cancelled'
      : appointment.status === 'Visited'
        ? 'Visited'
        : currentServing >= appointment.queueToken
          ? 'Your turn'
          : 'Waiting',
    simulated: true,
  }
}

export async function getQueue(request, response) {
  const appointment = await getAppointmentForUser(request.params.id, request.user)
  const state = await QueueState.findOne({ doctorId: appointment.doctorId, date: appointment.date }).lean()
  response.json({ data: queueDetails(appointment, state) })
}

export async function advanceQueue(request, response) {
  if (request.user?.role !== 'doctor') throw new ApiError(403, 'Only doctors can update the patient queue.')
  const appointment = await getAppointmentForUser(request.params.id, request.user)
  if (appointment.status !== 'Confirmed') throw new ApiError(409, 'Only confirmed appointments have an active queue.')
  const filter = { doctorId: appointment.doctorId, date: appointment.date, currentServing: { $lt: appointment.queueToken } }
  await QueueState.findOneAndUpdate(filter, { $inc: { currentServing: 1 } })
  const state = await QueueState.findOne({ doctorId: appointment.doctorId, date: appointment.date }).lean()
  response.json({ data: queueDetails(appointment, state) })
}
