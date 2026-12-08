import mongoose from 'mongoose'
import { Doctor } from '../models/Doctor.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { readAuthToken, verifyAuthToken } from '../services/authService.js'

export async function requireAuth(request, _response, next) {
  try {
    const token = readAuthToken(request)
    if (!token) throw new ApiError(401, 'Please sign in to continue.')
    const payload = verifyAuthToken(token)
    if (!mongoose.isValidObjectId(payload.sub)) throw new ApiError(401, 'Please sign in again.')
    let user = null
    if (payload.role === 'doctor') {
      user = await Doctor.findById(payload.sub).lean()
      if (user) user = { ...user, role: 'doctor', doctorId: user.slug }
    }
    if (!user) user = await User.findById(payload.sub).lean()
    if (!user) throw new ApiError(401, 'Please sign in again.')
    request.user = user
    next()
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(401, 'Your session has expired. Please sign in again.'))
  }
}
