# CampusPulse — College Event Registration System

A full-stack **MERN (MongoDB, Express.js, React.js, Node.js)** web application converted from a Core Java console project (`collegeEventRegistration`). It helps colleges manage events, student registrations, cancellations, and reports in one place.

---

## Features

- **Events Page:** Browse events, search by title/venue/ID, filter by category (`Technical`, `Cultural`, `Sports`, `Other`), and check live available seats.
- **Student Portal:**
  - Opens on the **Register** page (`First Name`, `Department`, `Email`, `Password`, `Confirm Password`).
  - Encrypts passwords (`scrypt`), generates a unique **User ID** (e.g., `STU-0001`), and signs in with **JWT**.
  - Supports **Sign In** (using **User ID or Email** + password) and **Forgot Password** reset.
  - Displays the student's registered events (`ACTIVE` / `CANCELLED`) with **Cancel** support.
- **Admin Portal & Reports (Admin Only):**
  - Only Admins can access Admin Portal and Reports (students are blocked in the UI and receive `403` from the API).
  - Add, edit, and delete events, view event participants, search students, and download `report.txt`.

---

## Technologies Used

- **Frontend:** React.js, Vite, Lucide React, CSS
- **Backend:** Node.js, Express.js, JWT (`node:crypto` HS256), `scrypt` password encryption
- **Database:** MongoDB, Mongoose
- **Testing:** Node.js Test Runner (`node:test`)
- **AI Tool:** Code0 VS Code Extension (`frigga.code0`)

---

## Application Architecture

```text
React Frontend (:5173) ──(/api proxy + JWT)──▶ Express API (:5000) ──▶ MongoDB
  ├── EventsPage                                  ├── /api/auth
  ├── StudentPortalPage                           ├── /api/events
  ├── AdminLoginPage / AdminPortalPage            ├── /api/students & /api/registrations
  └── ReportsPage                                 └── /api/reports
```

---

## Setup and Installation

**Prerequisites:** Node.js (v18+) and MongoDB.

```bash
git clone <your-public-github-repository-url>
cd frigga
npm run install:all
```

Copy `backend/.env.example` to `backend/.env` and update values if needed:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/college_event_registration
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=campuspulse-dev-jwt-secret-change-in-production
JWT_EXPIRES_IN_SECONDS=604800
ADMIN_USER_ID=ADM-0001
ADMIN_EMAIL=admin@college.edu
ADMIN_PASSWORD=Admin@123
```

---

## How to Run

1. Make sure MongoDB is running.
2. Seed sample data (optional — also auto-seeds on first start):
   ```bash
   npm run seed
   ```
3. Start the backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) in two terminals:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
4. Open `http://localhost:5173` in your browser.
5. Run tests and frontend build:
   ```bash
   npm test
   npm run build:frontend
   ```

---

## Screenshots & Links

- **GitHub Repository:** `<your-public-github-repository-url>`
- **Demo Video / Link:** `<your-demo-link>`

> Add screenshots in `docs/screenshots/` (Events, Student Register/Dashboard, Admin Portal, Reports).

---

## AI Development Experience (Code0)

> Review and update with your own Code0 VS Code observations before submitting.

1. **Java to MERN Conversion:** Code0 helped convert the Java `EventService` rules (capacity `1–1000`, duplicate check, cancellation rules) into Express services. I verified each validation and error status (`400`, `403`, `404`, `409`). Outcome: clean backend service layer.
2. **MongoDB Schema Design:** Code0 helped design the Mongoose models and partial unique index on active registrations. I verified duplicate rejection and re-registration after cancel in MongoDB. Outcome: reliable database constraints.
3. **JWT Auth & Role Protection:** Code0 helped implement encrypted passwords (`scrypt`), unique `STU-XXXX` User IDs, JWT login, and Admin-only access control. I verified that students cannot access Admin or Reports routes (`403`). Outcome: secure role-based access.
4. **React Portal UI:** Code0 helped build the Register-first Student Portal (with Sign In and Forgot Password) and Admin dashboard. I tested every form and verified `npm run build:frontend`. Outcome: clean, working UI.
5. **Testing & Debugging:** Code0 helped write unit and API tests in `backend/tests/`. I ran `npm test` and verified all 14 tests passed. Outcome: tested end-to-end workflows.

---

## Known Limitations

1. **Local Password Reset Code (No Email/SMTP Server):** The Forgot Password workflow generates a 15-minute reset code and shows a preview directly in the UI instead of emailing it via an external SMTP provider.
2. **Non-Transactional Seat Capacity Check:** `registerStudentForEvent` verifies `activeCount < capacity` before inserting a registration without a multi-document MongoDB transaction (so it works on standalone MongoDB instances); under simultaneous requests for the final seat, an atomic transaction on a replica set would be needed.
3. **No Login / Reset Rate Limiting:** Authentication and password-reset endpoints do not currently enforce IP or account-based rate limiting.
4. **Single-Process Sequential Counters (`Counter` Collection):** Human-readable IDs (`STU-0001`, `eventId`, `registrationId`) rely on an atomic MongoDB `Counter` collection alongside `_id`, which suits single-region deployments rather than multi-region writes.
5. **No Automated Frontend Browser E2E Suite:** Backend validation, MongoDB persistence, JWT auth, and RBAC workflows are covered by automated tests (`npm test`), while frontend rendering and production bundling are verified via `npm run build:frontend` and manual browser checks.
