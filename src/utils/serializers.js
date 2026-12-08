export const serializeDepartment = (department) => ({
  id: department.slug,
  name: department.name,
  description: department.description,
  icon: department.icon,
  color: department.color,
})

export const serializeDoctor = (doctor) => ({
  id: doctor.slug,
  name: doctor.name,
  specialty: doctor.specialty,
  department: doctor.department,
  degree: doctor.degree,
  experience: doctor.experience,
  rating: doctor.rating,
  reviews: doctor.reviews,
  fee: doctor.fee,
  languages: doctor.languages,
  types: doctor.types,
  days: doctor.days,
  slots: doctor.slots,
  initials: doctor.initials,
  color: doctor.color,
  bio: doctor.bio,
  isPublished: doctor.isPublished !== false,
})

export const serializeAnnouncement = (announcement) => ({
  id: String(announcement._id),
  tag: announcement.tag,
  title: announcement.title,
  detail: announcement.detail,
})

export const serializeAppointment = (appointment) => ({
  id: appointment.reference,
  doctorId: appointment.doctorId,
  date: appointment.date,
  slot: appointment.slot,
  type: appointment.type,
  patientName: appointment.patientName,
  phone: appointment.phone,
  age: appointment.age,
  reason: appointment.reason,
  status: appointment.status,
  queueToken: appointment.queueToken,
  createdAt: appointment.createdAt,
})
