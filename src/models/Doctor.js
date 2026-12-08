import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, lowercase: true, trim: true, maxlength: 254 },
    phone: { type: String, match: /^[6-9]\d{9}$/ },
    passwordHash: { type: String, select: false },
    role: { type: String, default: "doctor" },
    specialty: { type: String, required: true },
    department: { type: String, required: true },
    degree: { type: String, required: true },
    experience: { type: Number, required: true, min: 0 },
    rating: { type: Number, required: true, min: 0, max: 5 },
    reviews: { type: Number, required: true, min: 0 },
    fee: { type: Number, required: true, min: 0 },
    languages: [{ type: String }],
    types: [{ type: String, enum: ["In-clinic", "Video consult"] }],
    days: [{ type: Number, min: 0, max: 6 }],
    slots: [{ type: String }],
    initials: { type: String, required: true },
    color: { type: String, required: true },
    bio: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isPublished: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

doctorSchema.index({ slug: 1 }, { unique: true });
doctorSchema.index({ email: 1 }, { unique: true, sparse: true });
doctorSchema.index({ phone: 1 }, { unique: true, sparse: true });
doctorSchema.index({ department: 1, name: 1 });

export const Doctor = mongoose.model("Doctor", doctorSchema);
