import mongoose from "mongoose";
import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { Department } from "../models/Department.js";
import { QueueState } from "../models/QueueState.js";
import { User } from "../models/User.js";

export async function connectDatabase(uri) {
  if (!uri)
    throw new Error(
      "MONGODB_URI is required. Copy backend/.env.example to backend/.env.",
    );
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([
    Appointment.init(),
    Doctor.init(),
    Department.init(),
    QueueState.init(),
    User.init(),
  ]);
  return mongoose.connection;
}
