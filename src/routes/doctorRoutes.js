import { Router } from 'express'
import { getDoctorDashboard, getDoctorProfile, updateDoctorSchedule } from '../controllers/doctorController.js'
import { requireAuth } from '../middleware/requireAuth.js'

export const doctorRouter = Router()
doctorRouter.use(requireAuth)
doctorRouter.get('/dashboard', getDoctorDashboard)
doctorRouter.get('/profile', getDoctorProfile)
doctorRouter.put('/schedule', updateDoctorSchedule)
