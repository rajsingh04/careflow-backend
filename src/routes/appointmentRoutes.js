import { Router } from "express";
import {
  cancelAppointment,
  createAppointment,
  listAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
} from "../controllers/appointmentController.js";
import { requireAuth } from "../middleware/requireAuth.js";

export const appointmentRouter = Router();
appointmentRouter.use(requireAuth);
appointmentRouter.get("/", listAppointments);
appointmentRouter.post("/", createAppointment);
appointmentRouter.patch("/:id/reschedule", rescheduleAppointment);
appointmentRouter.patch("/:id/cancel", cancelAppointment);
appointmentRouter.patch("/:id/status", updateAppointmentStatus);
