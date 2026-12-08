import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { Department } from '../models/Department.js'
import { Doctor } from '../models/Doctor.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'

const COOKIE_NAME = 'careflow_auth'
const TOKEN_AGE_MS = 7 * 24 * 60 * 60 * 1000
const AVATAR_COLORS = ['mint', 'blue', 'rose', 'amber', 'violet']

export const VALID_ROLES = ['patient', 'doctor']

export const publicUser = (user) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role || (user.slug ? 'doctor' : 'patient'),
  doctorId: user.slug || user.doctorId || null,
})

function buildInitials(name) {
  const parts = name.replace(/^dr\.?\s+/i, '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'DR'
  return parts.slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

function slugifyDoctorName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'doctor'
}

export function validateRegistration(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const role = body.role === undefined ? 'patient' : typeof body.role === 'string' ? body.role.trim().toLowerCase() : ''
  if (name.length < 2 || name.length > 80) throw new ApiError(400, 'Name must be 2–80 characters.')
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, 'Enter a valid email address.')
  if (!/^[6-9]\d{9}$/.test(phone)) throw new ApiError(400, 'Enter a valid 10-digit Indian mobile number.')
  if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) throw new ApiError(400, 'Password must be at least 12 characters and at most 72 bytes.')
  if (!VALID_ROLES.includes(role)) throw new ApiError(400, 'Choose either patient or doctor account.')

  if (role === 'patient') return { name, email, phone, password, role }

  const specialty = typeof body.specialty === 'string' ? body.specialty.trim() : ''
  const department = typeof body.department === 'string' ? body.department.trim().toLowerCase() : ''
  const degree = typeof body.degree === 'string' ? body.degree.trim() : ''
  const experience = Number(body.experience)
  const fee = Number(body.fee)
  const bio = typeof body.bio === 'string' ? body.bio.trim() : ''
  const rawLanguages = Array.isArray(body.languages)
    ? body.languages
    : typeof body.languages === 'string'
      ? body.languages.split(',').map((item) => item.trim()).filter(Boolean)
      : []

  if (specialty.length < 2 || specialty.length > 80) throw new ApiError(400, 'Enter your medical specialty (2–80 characters).')
  if (!department) throw new ApiError(400, 'Select a hospital department.')
  if (degree.length < 2 || degree.length > 100) throw new ApiError(400, 'Enter your medical degree / qualification.')
  if (!Number.isFinite(experience) || experience < 0 || experience > 70) throw new ApiError(400, 'Enter valid years of experience (0–70).')
  if (!Number.isFinite(fee) || fee < 0 || fee > 50000) throw new ApiError(400, 'Enter a valid consultation fee.')
  if (!rawLanguages.length) throw new ApiError(400, 'Enter at least one spoken language.')
  if (bio.length < 10 || bio.length > 400) throw new ApiError(400, 'Enter a short bio (10–400 characters).')

  return {
    name, email, phone, password, role,
    doctorProfile: { specialty, department, degree, experience, fee, languages: rawLanguages, bio },
  }
}

export async function registerUser(body) {
  const { name, email, phone, password, role, doctorProfile } = validateRegistration(body)
  const [userExists, doctorExists] = await Promise.all([
    User.exists({ $or: [{ email }, { phone }] }),
    Doctor.exists({ $or: [{ email }, { phone }] }),
  ])
  if (userExists || doctorExists) throw new ApiError(409, 'An account already uses this email or mobile number.')

  const passwordHash = await bcrypt.hash(password, 12)

  if (role === 'doctor') {
    const deptExists = await Department.exists({ slug: doctorProfile.department })
    if (!deptExists) throw new ApiError(400, 'Selected department does not exist.')

    const baseSlug = slugifyDoctorName(name)
    let slug = baseSlug
    let counter = 2
    while (await Doctor.exists({ slug })) {
      slug = `${baseSlug}-${counter++}`
    }
    const displayName = /^dr\.?\s/i.test(name) ? name : `Dr. ${name}`
    const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]
    return Doctor.create({
      slug,
      name: displayName,
      email,
      phone,
      passwordHash,
      role: 'doctor',
      specialty: doctorProfile.specialty,
      department: doctorProfile.department,
      degree: doctorProfile.degree,
      experience: doctorProfile.experience,
      rating: 4.8,
      reviews: 0,
      fee: doctorProfile.fee,
      languages: doctorProfile.languages,
      types: ['In-clinic'],
      days: [],
      slots: [],
      initials: buildInitials(displayName),
      color,
      bio: doctorProfile.bio,
      isPublished: false,
      order: 100,
    })
  }

  return User.create({ name, email, phone, role: 'patient', passwordHash })
}

export async function loginUser(body = {}) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const role = body.role === undefined ? '' : typeof body.role === 'string' ? body.role.trim().toLowerCase() : ''
  if (!email || !password) throw new ApiError(400, 'Enter your email and password.')
  if (role && !VALID_ROLES.includes(role)) throw new ApiError(400, 'Choose either patient or doctor login.')

  const [doctorAccount, userAccount] = await Promise.all([
    Doctor.findOne({ email }).select('+passwordHash'),
    User.findOne({ email }).select('+passwordHash'),
  ])

  const account = role === 'doctor'
    ? (doctorAccount || userAccount)
    : role === 'patient'
      ? (userAccount || doctorAccount)
      : (userAccount || doctorAccount)

  if (!account || !account.passwordHash || !await bcrypt.compare(password, account.passwordHash)) {
    throw new ApiError(401, 'Invalid email or password.')
  }

  const accountRole = account.role || (account.slug ? 'doctor' : 'patient')
  if (role && accountRole !== role) {
    throw new ApiError(403, `This account is registered as a ${accountRole}. Please switch to ${accountRole} login.`)
  }
  return account
}

export function setAuthCookie(response, user) {
  const role = user.role || (user.slug ? 'doctor' : 'patient')
  const token = jwt.sign({ sub: String(user._id), role }, process.env.JWT_SECRET, {
    expiresIn: '7d', issuer: 'careflow-api', audience: 'careflow-web',
  })
  response.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: TOKEN_AGE_MS,
    path: '/',
  })
}

export function clearAuthCookie(response) {
  response.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  })
}

export function readAuthToken(request) {
  return request.cookies?.[COOKIE_NAME]
}

export function verifyAuthToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, { issuer: 'careflow-api', audience: 'careflow-web' })
}
