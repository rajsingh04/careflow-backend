import { ActivityEvent } from '../models/ActivityEvent.js'
import { Appointment } from '../models/Appointment.js'
import { Department } from '../models/Department.js'
import { Doctor } from '../models/Doctor.js'
import { buildInsights } from '../services/insightService.js'
import { ApiError } from '../utils/ApiError.js'
import { serializeDepartment, serializeDoctor } from '../utils/serializers.js'

export async function recordActivity(request, response) {
  const { category, key } = request.body || {}
  const sessionId = typeof request.body?.sessionId === 'string' ? request.body.sessionId.trim() : ''
  if (!['departments', 'doctors', 'windows'].includes(category) || typeof key !== 'string' || key.length > 80 || sessionId.length > 80) throw new ApiError(400, 'Invalid activity event.')
  const valid = category === 'windows'
    ? ['Morning', 'Afternoon', 'Evening'].includes(key)
    : category === 'departments'
      ? Boolean(await Department.exists({ slug: key }))
      : Boolean(await Doctor.exists({ slug: key }))
  if (!valid) throw new ApiError(400, 'Unknown activity key.')
  await ActivityEvent.create({ category, key, sessionId, userId: request.user._id })
  response.status(201).json({ message: 'Activity recorded.' })
}

export async function getInsights(request, response) {
  const [events, personalEvents, appointments, departments, doctors] = await Promise.all([
    ActivityEvent.find().select('category key').lean(),
    ActivityEvent.find({ userId: request.user._id }).select('category key').lean(),
    Appointment.find().select('date status').lean(),
    Department.find().sort({ order: 1 }).lean(),
    Doctor.find().sort({ order: 1 }).lean(),
  ])
  response.json({
    data: buildInsights(events, personalEvents, appointments, {
      departments: departments.map(serializeDepartment),
      doctors: doctors.map(serializeDoctor),
    }),
  })
}
