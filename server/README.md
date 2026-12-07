# MAU Tulu Awuliya Clinic API

REST API and authenticated Socket.IO events for student clinic patient flow, queues, department routing, clinical records, laboratory results, pharmacy dispensing, inventory, and reports.

## Requirements and setup

- Node.js 20+
- MongoDB. Pharmacy dispensing uses MongoDB transactions, so use a replica set (including a single-node replica set for local development).

```powershell
Copy-Item .env.example .env
npm install
npm run seed
npm run dev
```

Set a unique random `JWT_SECRET` of at least 32 characters, an appropriate `MONGODB_URI`, and the frontend origin(s) in `CORS_ORIGIN` (comma-separated). Production seeding requires `SEED_PASSWORD`; all seeded accounts share it. Development uses `ChangeMe123!` if no seed password is set. Change seed credentials immediately and never expose them in production.

Seeded logins use `mau_<role>` for username and `<role>@clinic.mau.local` for email, where role is one of `admin`, `card_room`, `exam_room`, `emergency_room`, `laboratory`, `injection_dressing`, `dispensary`, `drug_store`, or `clinic_head`.

## REST endpoints

All endpoints other than `POST /api/auth/login` and `GET /health` require `Authorization: Bearer <JWT>` as specified by their role access.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/register` | admin |
| POST | `/api/auth/login` | Public; accepts `identifier` (username or email) and `password` |
| GET | `/api/auth/me` | Authenticated staff |
| GET, POST | `/api/students/search?q=...`, `/api/students` | Care team search; card room/admin create |
| GET | `/api/students/:id` | Care team; `id` can be MongoDB ID or student ID |
| POST | `/api/visits/check-in` | card room/admin; body: `studentId`, optional boolean `emergency` |
| PUT | `/api/visits/:id/route` | Exam/emergency/injection staff, clinic head, admin |
| GET | `/api/queue?unit=...` | Unit staff, clinic head, admin |
| PUT | `/api/queue/:id/next`, `/api/queue/:id/status` | Queue's unit staff, clinic head, admin |
| POST | `/api/clinical/consultation` | Exam/emergency clinician, clinic head, admin |
| POST | `/api/labs/request` | Exam/emergency clinician, clinic head, admin |
| PUT | `/api/labs/:id/result` | Laboratory/admin |
| GET | `/api/pharmacy/prescriptions`, PUT | Dispensary/admin |
| GET, POST | `/api/inventory` | Drug store, dispensary, clinic head, admin; create is drug store/admin only |
| GET | `/api/reports/opd-register`, `/api/reports/referrals`, `/api/reports/analytics` | Clinic head/admin |

Visit routing accepts `{ "unit": "exam_room|emergency_room|laboratory|injection_dressing|dispensary" }`. For referral, pass `{ "unit": "referral", "destinationFacility": "...", "reason": "..." }`. Clinical consultation can optionally include `medicines` to create a pending prescription and dispensary queue item. Queue list entries are sorted with serving items first, then emergency priority, then arrival time.

Supported Socket.IO events use the same JWT in `auth.token`. Unit staff join only their own queue room; clinic head and admin join all. Queue updates emit `queue:updated`. Completed lab results emit `lab:result` to the requesting room and enqueue the visit back to that room.

## Operational notes

- `GET /health` is a liveness check; production deployments should add a database readiness check at the platform level.
- The database should run with automatic index creation disabled in production and indexes created as a deployment migration.
- Patient health data is returned only to authenticated roles authorized for care/reporting. Deploy behind TLS and restrict database/network access; configure backups and retention to meet applicable health-data requirements.
- Pharmacy dispensing deducts unexpired stock and marks the prescription dispensed in one transaction. Duplicate drug names across batches are consumed by earliest expiry first.
