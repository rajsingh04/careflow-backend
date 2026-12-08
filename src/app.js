import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { catalogRouter } from './routes/catalogRoutes.js'
import { appointmentRouter } from './routes/appointmentRoutes.js'
import { queueRouter } from './routes/queueRoutes.js'
import { insightRouter } from './routes/insightRoutes.js'
import { doctorRouter } from './routes/doctorRoutes.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import { authRouter } from './routes/authRoutes.js'

export function createApp() {
  const app = express()
  const defaultOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173', 'https://careflow-silk-tau.vercel.app']
  const envOrigins = (process.env.FRONTEND_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean)
  const origins = [...new Set([...defaultOrigins, ...envOrigins])]
  app.disable('x-powered-by')
  app.use(cors({ origin: origins, credentials: true }))
  app.use(express.json({ limit: '32kb' }))
  app.use(cookieParser())
  app.use((request, response, next) => {
    const origin = request.get('origin')
    if (origin && !origins.includes(origin) && !['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return response.status(403).json({ error: 'Origin not allowed.' })
    next()
  })
  app.get('/api/health', (_request, response) => response.json({ status: 'ok', service: 'careflow-api' }))
  app.use('/api/auth', authRouter)
  app.use('/api', catalogRouter)
  app.use('/api/appointments', appointmentRouter)
  app.use('/api/queue', queueRouter)
  app.use('/api/doctor', doctorRouter)
  app.use('/api', insightRouter)
  app.use(notFound)
  app.use(errorHandler)
  return app
}
