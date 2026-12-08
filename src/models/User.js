import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  phone: { type: String, required: true, match: /^[6-9]\d{9}$/ },
  role: { type: String, enum: ['patient', 'doctor'], default: 'patient' },
  doctorId: { type: String },
  passwordHash: { type: String, required: true, select: false },
}, { timestamps: true })

userSchema.index({ email: 1 }, { unique: true })
userSchema.index({ phone: 1 }, { unique: true })

export const User = mongoose.model('User', userSchema)
