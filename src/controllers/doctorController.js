import { Appointment } from '../models/Appointment.js'
import { Department } from '../models/Department.js'
import { Doctor } from '../models/Doctor.js'
import { fetchRegionalDiseaseData, summarizeDoctorDashboard } from '../services/doctorDashboardService.js'
import { ApiError } from '../utils/ApiError.js'
import { serializeDoctor } from '../utils/serializers.js'

const SLOT_REGEX = /^(0?[1-9]|1[0-2]):[0-5]\d\s(AM|PM)$/

async function findDoctorForUser(user) {
  if (user?.role !== 'doctor') throw new ApiError(403, 'Doctor access required.')
  const orConditions = [{ _id: user._id }, { userId: user._id }]
  if (user.doctorId) orConditions.push({ slug: user.doctorId })
  if (user.email) orConditions.push({ email: user.email })
  return Doctor.findOne({ $or: orConditions })
}

export async function getDoctorDashboard(request, response) {
  if (request.user?.role !== 'doctor') throw new ApiError(403, 'Doctor access required.')
  const [appointments, doctors, departments, regionalDiseases, doctorProfile] = await Promise.all([
    Appointment.find().sort({ date: -1, createdAt: -1 }).lean(),
    Doctor.find().select('slug specialty department').lean(),
    Department.find().select('slug name').lean(),
    fetchRegionalDiseaseData(),
    findDoctorForUser(request.user),
  ])
  const hospitalStats = summarizeDoctorDashboard(appointments, doctors, departments)
  response.json({
    data: {
      ...hospitalStats,
      regionalDiseases,
      doctorProfile: doctorProfile ? serializeDoctor(doctorProfile) : null,
    },
  })
}

export async function getDoctorProfile(request, response) {
  const doctor = await findDoctorForUser(request.user)
  response.json({ data: doctor ? serializeDoctor(doctor) : null })
}

export async function updateDoctorSchedule(request, response) {
  const doctor = await findDoctorForUser(request.user)
  if (!doctor) throw new ApiError(404, 'Doctor profile not found for this account.')

  const body = request.body || {}
  const days = Array.isArray(body.days)
    ? [...new Set(body.days.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b)
    : []
  const slots = Array.isArray(body.slots)
    ? [...new Set(body.slots.map((slot) => String(slot).trim()).filter((slot) => SLOT_REGEX.test(slot)))]
    : []
  const types = Array.isArray(body.types)
    ? [...new Set(body.types.filter((type) => ['In-clinic', 'Video consult'].includes(type)))]
    : []

  if (!days.length) throw new ApiError(400, 'Select at least one available day.')
  if (!slots.length) throw new ApiError(400, 'Select at least one appointment time slot.')
  if (!types.length) throw new ApiError(400, 'Select at least one consultation type.')

  if (body.fee !== undefined) {
    const fee = Number(body.fee)
    if (!Number.isFinite(fee) || fee < 0 || fee > 50000) throw new ApiError(400, 'Enter a valid consultation fee.')
    doctor.fee = fee
  }

  doctor.days = days
  doctor.slots = slots
  doctor.types = types
  doctor.isPublished = true
  await doctor.save()

  response.json({ data: serializeDoctor(doctor) })
}
