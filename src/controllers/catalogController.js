import { Announcement } from "../models/Announcement.js";
import { Appointment } from "../models/Appointment.js";
import { Department } from "../models/Department.js";
import { Doctor } from "../models/Doctor.js";
import { ApiError } from "../utils/ApiError.js";
import { assertFutureSlot, parseVisitDate } from "../utils/dateTime.js";
import { serializeAnnouncement, serializeDepartment, serializeDoctor } from "../utils/serializers.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function listDepartments(_request, response) {
  const departments = await Department.find().sort({ order: 1 }).lean();
  response.json({ data: departments.map(serializeDepartment) });
}

export async function listAnnouncements(_request, response) {
  const announcements = await Announcement.find().sort({ order: 1 }).lean();
  response.json({ data: announcements.map(serializeAnnouncement) });
}

export async function listDoctors(request, response) {
  const search = String(request.query.search || "").trim();
  const department = String(request.query.department || "").trim();
  const type = String(request.query.type || "").trim();
  if (search.length > 80)
    throw new ApiError(400, "Search must be 80 characters or fewer.");
  const filter = { isPublished: { $ne: false } };
  if (department && department !== "all") filter.department = department;
  if (type && type !== "All types") filter.types = type;
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { specialty: regex }, { degree: regex }];
  }
  const doctors = await Doctor.find(filter).sort({ order: 1 }).lean();
  response.json({ data: doctors.map(serializeDoctor) });
}

export async function getDoctor(request, response) {
  const doctor = await Doctor.findOne({ slug: request.params.id, isPublished: { $ne: false } }).lean();
  if (!doctor) throw new ApiError(404, "Doctor not found.");
  response.json({ data: serializeDoctor(doctor) });
}

export async function getDoctorSlots(request, response) {
  const doctor = await Doctor.findOne({ slug: request.params.id, isPublished: { $ne: false } }).lean();
  if (!doctor) throw new ApiError(404, "Doctor not found.");
  const date = String(request.query.date || "");
  const day = parseVisitDate(date).getUTCDay();
  if (!doctor.days.includes(day))
    return response.json({ data: { doctorId: doctor.slug, date, slots: [] } });
  const bookings = await Appointment.find({
    doctorId: doctor.slug,
    date,
    status: "Confirmed",
  })
    .select("slot")
    .lean();
  const taken = new Set(bookings.map((item) => item.slot));
  const slots = doctor.slots.map((time) => {
    let future = true;
    try {
      assertFutureSlot(date, time);
    } catch {
      future = false;
    }
    return { time, available: future && !taken.has(time) };
  });
  response.json({ data: { doctorId: doctor.slug, date, slots } });
}
