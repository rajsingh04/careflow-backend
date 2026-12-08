import test from 'node:test'
import assert from 'node:assert/strict'
import { buildInsights } from '../src/services/insightService.js'
import { summarizeDoctorDashboard } from '../src/services/doctorDashboardService.js'

test('personal activity changes suggested care and recommendations', () => {
  const personal = [
    { category: 'departments', key: 'dermatology' },
    { category: 'doctors', key: 'priya-nair' },
  ]
  const insights = buildInsights(personal, personal)
  assert.equal(insights.suggestedDepartment.id, 'dermatology')
  assert.equal(insights.recommendedDoctors[0].id, 'priya-nair')
  assert.equal(insights.appointmentQueueTrends.length, 7)
  assert.equal(insights.popularAppointmentTimes[0].window, 'Morning')
})

test('doctor dashboard summary identifies regular patients and visit counts', () => {
  const appointments = [
    { doctorId: 'dr-1', patientName: 'Aarav', phone: '9876543210', age: 30, date: '2026-12-01', reason: 'Fever', status: 'Visited' },
    { doctorId: 'dr-1', patientName: 'Aarav', phone: '9876543210', age: 30, date: '2026-12-05', reason: 'Follow-up', status: 'Confirmed' },
    { doctorId: 'dr-1', patientName: 'Meera', phone: '9876500000', age: 25, date: '2026-12-06', reason: 'Checkup', status: 'Cancelled' },
  ]
  const doctors = [{ slug: 'dr-1', specialty: 'Cardiology', department: 'cardiology' }]
  const departments = [{ slug: 'cardiology', name: 'Cardiology' }]
  const result = summarizeDoctorDashboard(appointments, doctors, departments)
  assert.equal(result.summary.uniquePatients, 2)
  assert.equal(result.summary.regularPatientsCount, 1)
  assert.equal(result.regularPatients[0].patientName, 'Aarav')
  assert.equal(result.regularPatients[0].totalVisits, 2)
  assert.equal(result.topDepartments[0].name, 'Cardiology')
})
