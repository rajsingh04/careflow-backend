import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'
import { Announcement } from '../models/Announcement.js'
import { Department } from '../models/Department.js'
import { Doctor } from '../models/Doctor.js'
import { connectDatabase } from '../config/database.js'

const catalogUrl = new URL('../data/catalog.json', import.meta.url)

export async function seedCatalog() {
  const catalog = JSON.parse(await readFile(catalogUrl, 'utf8'))
  await Department.bulkWrite(catalog.departments.map((item, order) => {
    const department = { ...item }
    delete department.id
    delete department.searches
    return { updateOne: { filter: { slug: item.id }, update: { $set: { ...department, slug: item.id, order } }, upsert: true } }
  }))
  await Doctor.bulkWrite(catalog.doctors.map(({ id, ...doctor }, order) => ({
    updateOne: { filter: { slug: id }, update: { $set: { ...doctor, slug: id, order } }, upsert: true },
  })))
  await Announcement.bulkWrite((catalog.announcements || []).map((item, order) => ({
    updateOne: { filter: { title: item.title }, update: { $set: { ...item, order } }, upsert: true },
  })))
  return {
    departments: catalog.departments.length,
    doctors: catalog.doctors.length,
    announcements: (catalog.announcements || []).length,
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await connectDatabase(process.env.MONGODB_URI)
    const result = await seedCatalog()
    console.info(`Seeded ${result.departments} departments and ${result.doctors} doctors.`)
  } catch (error) {
    console.error('Seed failed:', error.message)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
