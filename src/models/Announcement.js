import mongoose from 'mongoose'

const announcementSchema = new mongoose.Schema({
  tag: { type: String, required: true, trim: true, maxlength: 40 },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  detail: { type: String, required: true, trim: true, maxlength: 500 },
  order: { type: Number, default: 0 },
}, { timestamps: true })

announcementSchema.index({ title: 1 }, { unique: true })

export const Announcement = mongoose.model('Announcement', announcementSchema)
