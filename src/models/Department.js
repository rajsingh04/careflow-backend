import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    icon: { type: String, required: true },
    color: { type: String, required: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

departmentSchema.index({ slug: 1 }, { unique: true });

export const Department = mongoose.model("Department", departmentSchema);
