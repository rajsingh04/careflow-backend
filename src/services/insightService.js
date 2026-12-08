import { readFile } from 'node:fs/promises'

let catalog = { departments: [], doctors: [] }
try {
  catalog = JSON.parse(await readFile(new URL('../data/catalog.json', import.meta.url), 'utf8'))
} catch {
  // Fallback when running without local seed catalog; live DB data is passed by insightController.
}

const countMap = (events) => events.reduce((result, event) => {
  result[event.category] ??= {}
  result[event.category][event.key] = (result[event.category][event.key] || 0) + 1
  return result
}, {})

export function buildInsights(events = [], personalEvents = [], appointments = [], catalogData = {}) {
  const departments = catalogData.departments || catalog.departments
  const doctors = catalogData.doctors || catalog.doctors
  const global = countMap(events)
  const personal = countMap(personalEvents)
  const count = (category, key) => global[category]?.[key] || 0
  const preferredSpecialties = departments.map((department) => ({ ...department, searches: count('departments', department.id) })).sort((a, b) => b.searches - a.searches)
  const frequentlyViewedDoctors = doctors.map((doctor) => ({ ...doctor, views: count('doctors', doctor.id) })).sort((a, b) => b.views - a.views)
  const popularAppointmentTimes = ['Morning', 'Afternoon', 'Evening'].map((window) => ({ window, choices: count('windows', window) })).sort((a, b) => b.choices - a.choices)
  const recommendedDoctors = [...doctors].sort((a, b) => {
    const score = (doctor) => (personal.departments?.[doctor.department] || 0) * 4 + (personal.doctors?.[doctor.id] || 0) * 3 + doctor.rating * 2 + count('doctors', doctor.id) / 20
    return score(b) - score(a)
  }).slice(0, 3)
  const suggestedDepartment = [...departments].sort((a, b) => {
    const score = (department) => (personal.departments?.[department.id] || 0) * 2 + doctors.filter((doctor) => doctor.department === department.id).reduce((sum, doctor) => sum + (personal.doctors?.[doctor.id] || 0), 0)
    return score(b) - score(a)
  })[0] || null
  const bookingCounts = appointments.filter((item) => item.status !== 'Cancelled').reduce((result, item) => {
    const index = (new Date(`${item.date}T12:00:00Z`).getUTCDay() + 6) % 7
    result[index] = (result[index] || 0) + 1
    return result
  }, {})
  const statusSummary = appointments.reduce((summary, item) => {
    const key = item.status?.toLowerCase()
    if (key in summary) summary[key] += 1
    summary.total += 1
    return summary
  }, { confirmed: 0, visited: 0, cancelled: 0, total: 0 })
  const appointmentQueueTrends = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => ({
    day,
    appointments: bookingCounts[index] || 0,
    queueWaitMinutes: (bookingCounts[index] || 0) * 12,
  }))
  return { source: 'database-activity', suggestedDepartment, recommendedDoctors, preferredSpecialties, frequentlyViewedDoctors, popularAppointmentTimes, appointmentQueueTrends, statusSummary }
}
