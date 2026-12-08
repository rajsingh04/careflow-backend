import { Router } from 'express'
import { getInsights, recordActivity } from '../controllers/insightController.js'
import { requireAuth } from '../middleware/requireAuth.js'

export const insightRouter = Router()
insightRouter.get('/insights', requireAuth, getInsights)
insightRouter.post('/activity', requireAuth, recordActivity)
