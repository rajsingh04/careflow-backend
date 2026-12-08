import { Router } from 'express'
import { advanceQueue, getQueue } from '../controllers/queueController.js'
import { requireAuth } from '../middleware/requireAuth.js'

export const queueRouter = Router()
queueRouter.use(requireAuth)
queueRouter.get('/:id', getQueue)
queueRouter.post('/:id/advance', advanceQueue)
