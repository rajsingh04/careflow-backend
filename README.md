# Careflow API

An Express 5 and Mongoose backend organized by MVC layers. `models/` defines MongoDB documents, `controllers/` handles HTTP requests, `routes/` defines endpoints, `services/` holds booking and insight rules, and `middleware/` handles API errors. The seed script reads the shared catalogue from [`../shared/mockData.json`](../shared/mockData.json).

## Setup

Use Node.js 20.19+ and MongoDB. From the repository root:

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Set `MONGODB_URI` in `.env` to a local MongoDB or Atlas URI. The default port is `4000`. On an empty database, the server seeds the six departments and doctors. Run `npm run seed` to upsert catalogue changes later. `AUTO_SEED=false` disables startup seeding.

The React app calls these routes through the Vite `/api` proxy. From the repository root, run `npm run dev` for React and `npm run dev:api` for the API in separate terminals.

## Endpoints

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | API health |
| GET | `/api/departments` | Specialty directory |
| GET | `/api/doctors?search=&department=&type=` | Filter doctors |
| GET | `/api/doctors/:id` | Doctor profile |
| GET | `/api/doctors/:id/slots?date=YYYY-MM-DD` | Slot availability |
| GET | `/api/appointments?phone=9876543210` | Visits for a demo mobile number |
| POST | `/api/appointments` | Book a visit |
| PATCH | `/api/appointments/:id/reschedule` | Change a visit's date or slot |
| PATCH | `/api/appointments/:id/cancel` | Cancel a visit |
| GET | `/api/queue/:id?phone=9876543210` | Simulated queue position |
| POST | `/api/queue/:id/advance` | Advance the simulated queue |
| POST | `/api/activity` | Record a department, doctor or visit-window choice |
| GET | `/api/insights?sessionId=demo-session` | Rule-based insight summary |

Responses use `{ "data": ... }`; errors use `{ "error": "..." }`. Doctor `:id` is its slug (for example `ananya-mehta`), while appointment `:id` is the returned `CF...` booking reference. The slot endpoint includes each listed time with `available: true` or `false`.

Sample booking body:

```json
{
  "doctorId": "ananya-mehta",
  "date": "<next available YYYY-MM-DD>",
  "slot": "09:30 AM",
  "type": "In-clinic",
  "patientName": "Raj Singh",
  "phone": "9876543210",
  "age": 23,
  "reason": "Routine heart health consultation"
}
```

Use a future date on one of the doctor's available weekdays. Rescheduling takes `{ "phone": "9876543210", "date": "...", "slot": "...", "type": "In-clinic" }`. Cancellation and queue advancement take `{ "phone": "9876543210" }`. An activity body is `{ "category": "departments", "key": "cardiology", "sessionId": "demo-session" }`.

The API uses Indian time for slot validation and a unique MongoDB index to prevent duplicate confirmed bookings for one doctor and time. The phone check is only a demo lookup, not authentication. Use test data; add proper sign-in and access control before handling real patient records. Queue positions, wait estimates, and insight baselines are simulated.

Run `npm test` for the backend's validation, insight, and HTTP smoke tests. A live MongoDB instance is required to exercise database read and write routes end to end.
