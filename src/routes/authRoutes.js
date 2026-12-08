import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { login, logout, me, register } from '../controllers/authController.js'
import { requireAuth } from '../middleware/requireAuth.js'

export const authRouter = Router()
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many attempts. Please try again later.' } })
authRouter.post('/register', authLimiter, register)
authRouter.post('/login', authLimiter, login)
authRouter.post('/logout', requireAuth, logout)
authRouter.get('/me', requireAuth, me)
