import { Router } from 'express'
import { getDoctor, getDoctorSlots, listAnnouncements, listDepartments, listDoctors } from '../controllers/catalogController.js'

export const catalogRouter = Router()
catalogRouter.get('/announcements', listAnnouncements)
catalogRouter.get('/departments', listDepartments)
catalogRouter.get('/doctors', listDoctors)
catalogRouter.get('/doctors/:id/slots', getDoctorSlots)
catalogRouter.get('/doctors/:id', getDoctor)
