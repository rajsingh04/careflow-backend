import mongoose from "mongoose";

const queueStateSchema = new mongoose.Schema(
  {
    doctorId: { type: String, required: true },
    date: { type: String, required: true },
    nextToken: { type: Number, required: true, min: 0 },
    currentServing: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true },
);

queueStateSchema.index({ doctorId: 1, date: 1 }, { unique: true });

export const QueueState = mongoose.model("QueueState", queueStateSchema);
