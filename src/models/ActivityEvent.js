import mongoose from 'mongoose'

const activityEventSchema = new mongoose.Schema({
  category: { type: String, required: true, enum: ['departments', 'doctors', 'windows'] },
  key: { type: String, required: true, maxlength: 80 },
  sessionId: { type: String, maxlength: 80, default: '' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })

activityEventSchema.index({ category: 1, key: 1 })
activityEventSchema.index({ sessionId: 1, category: 1 })
activityEventSchema.index({ userId: 1, category: 1 })

export const ActivityEvent = mongoose.model('ActivityEvent', activityEventSchema)
