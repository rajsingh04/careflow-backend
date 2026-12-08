import 'dotenv/config'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { connectDatabase } from './config/database.js'
import { Announcement } from './models/Announcement.js'
import { Doctor } from './models/Doctor.js'
import { seedCatalog } from './scripts/seed.js'

const port = Number(process.env.PORT || 4000)

try {
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET, 'utf8') < 32) throw new Error('JWT_SECRET must contain at least 32 bytes. Add it to backend/.env.')
  await connectDatabase(process.env.MONGODB_URI)
  if (process.env.AUTO_SEED !== 'false' && (await Doctor.countDocuments() === 0 || await Announcement.countDocuments() === 0)) {
    await seedCatalog()
    console.info('Seeded the Careflow doctor catalogue.')
  }
  const server = createApp().listen(port, () => console.info(`Careflow API listening on http://localhost:${port}`))
  const shutdown = () => server.close(async () => {
    await mongoose.disconnect()
    process.exit(0)
  })
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
} catch (error) {
  console.error('API startup failed:', error.message)
  await mongoose.disconnect()
  process.exitCode = 1
}
