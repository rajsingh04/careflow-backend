import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    doctorId: { type: String, required: true },
    date: { type: String, required: true },
    slot: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: ["In-clinic", "Video consult"],
    },
    patientName: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, match: /^[6-9]\d{9}$/ },
    age: { type: Number, required: true, min: 1, max: 120 },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ["Confirmed", "Visited", "Cancelled"],
      default: "Confirmed",
    },
    queueToken: { type: Number, required: true },
  },
  { timestamps: true },
);

appointmentSchema.index({ reference: 1 }, { unique: true });
appointmentSchema.index(
  { doctorId: 1, date: 1, slot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "Confirmed" },
  },
);
appointmentSchema.index({ createdAt: -1 });
appointmentSchema.index({ userId: 1, createdAt: -1 });

export const Appointment = mongoose.model("Appointment", appointmentSchema);
