import test from 'node:test'
import assert from 'node:assert/strict'
import { validateRegistration } from '../src/services/authService.js'
import { updateBookingStatus } from '../src/services/bookingService.js'
import { ApiError } from '../src/utils/ApiError.js'

test('registration normalizes account details and rejects weak input', () => {
  const account = validateRegistration({ name: ' Raj Singh ', email: 'RAJ@example.com', phone: '9876543210', password: 'a-long-demo-password' })
  assert.equal(account.name, 'Raj Singh')
  assert.equal(account.email, 'raj@example.com')
  assert.equal(account.role, 'patient')
  const doctor = validateRegistration({
    ...account,
    role: 'doctor',
    specialty: 'Cardiologist',
    department: 'cardiology',
    degree: 'MBBS, MD',
    experience: 8,
    fee: 700,
    languages: 'English, Hindi',
    bio: 'Experienced heart specialist focused on preventive care.',
  })
  assert.equal(doctor.role, 'doctor')
  assert.equal(doctor.doctorProfile.department, 'cardiology')
  assert.throws(() => validateRegistration({ ...account, role: 'doctor' }), ApiError)
  assert.throws(() => validateRegistration({ ...account, role: 'admin' }), ApiError)
  assert.throws(() => validateRegistration({ ...account, password: 'short' }), ApiError)
  assert.throws(() => validateRegistration({ ...account, phone: '1234567890' }), ApiError)
})

test('status updates require doctor role and valid status', async () => {
  await assert.rejects(() => updateBookingStatus('CF123', 'Visited', { role: 'patient' }), ApiError)
  await assert.rejects(() => updateBookingStatus('CF123', 'Unknown', { role: 'doctor' }), ApiError)
})
