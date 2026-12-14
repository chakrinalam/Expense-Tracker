# ExpenseFlow — Full-Stack Personal Finance Management System

ExpenseFlow is a production-ready, mobile-first full-stack personal finance management system built with **React 19, Vite, Tailwind CSS, Recharts, Node.js, Express 5, and MongoDB Atlas (Mongoose)**. Designed for daily personal use on Android (PWA) and desktop, it strictly separates personal income/expenses from lending and borrowing so your available balance is always accurate.

---

## Key Features

- **Accurate Financial Dashboard:** Live Available Balance, Total Income, Total Expenses, Money Given, Money Received Back, Outstanding Receivables, Outstanding Payables, Monthly Savings, Monthly Spending, Budget Utilisation, and Recent Transactions with date filters (`Today`, `This Week`, `This Month`, `Last Month`, `Custom Range`).
- **Strict Financial Accounting Separation:** Money lent to others is never treated as an expense, and money borrowed is never treated as income. Available balance is computed in integer minor currency units (**paise**):
  $$\text{Available Balance} = (\text{Income} - \text{Expenses}) - (\text{Lent} - \text{Received Back}) + (\text{Borrowed} - \text{Repaid})$$
- **People & Money Tracker:** Track friends, classmates, and family members with multiple lending/borrowing entries, partial repayments, overpayment/advance guards, pending vs settled status, date filtering, search, edit/delete balance recalculation, and an immutable **Audit Trail**.
- **Dedicated Income & Expense Management:** Separate views plus unified transaction ledger with custom categories, payment methods (`UPI`, `Cash`, `Debit Card`, `Bank Transfer`, `Credit Card`, `Other`), merchant/source fields, search, sorting, and pagination.
- **Monthly Budget Management:** Overall monthly budgets and category-specific budgets with **80% warning** and **100% exceeded** alerts, plus 6-month historical budget performance tracking.
- **Recurring Transactions:** Daily, weekly, monthly, and yearly schedules with pause/resume, end dates, and idempotent scheduled execution (`recurringId` + `recurringPeriodKey` unique index) to prevent duplicate entries.
- **Financial Analytics (Recharts):** Income vs expenses, category breakdown, income distribution, savings trends, 30-day & weekday spending patterns, lending/repayment trends, and outstanding receivables/payables.
- **Reports & Exports:** Custom date-range financial summaries with INR-formatted **CSV** and **PDF** downloads.
- **Mobile-First PWA & Offline Draft Sync:** Installable on Android Chrome, bottom navigation (`Home`, `Transactions`, `People`, `Budgets`, `Profile`), prominent **Quick-Add** floating button (6 quick actions), and offline draft queueing with idempotent `clientMutationId` auto-sync.
- **Security & Data Isolation:** JWT authentication, bcryptjs password hashing, Zod request validation, Helmet headers, strict production CORS allowlist, API rate limiting, and per-user query ownership.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, React Router DOM, Tailwind CSS v4, Axios, Recharts, Lucide React, React Hot Toast, jsPDF + jspdf-autotable |
| **Backend** | Node.js, Express 5, Mongoose, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `morgan` |
| **Database** | MongoDB Atlas / Local MongoDB (integer paise storage + indexed queries) |
| **Testing** | Vitest (unit + API), Supertest, `mongodb-memory-server`, Playwright (E2E) |
| **CI/CD & Hosting** | GitHub Actions, Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

---

## Application Architecture

```text
Browser / Android PWA (React 19 + Service Worker + Offline Draft Queue)
        │  Axios + JWT Bearer + clientMutationId
        ▼
Express 5 REST API (Helmet, CORS, Rate Limiter, Zod Validation, JWT Auth)
  ├── /api/auth          (Register, Login, Logout, Me)
  ├── /api/transactions  (Income/Expense CRUD, Categories, Search/Filter)
  ├── /api/people        (People, Lending, Borrowing, Repayments, Audit Trail)
  ├── /api/budgets       (Overall & Category Budgets, History, Alerts)
  ├── /api/recurring     (Recurring Rules, Pause/Resume, Idempotent Processor)
  ├── /api/analytics     (Summary, Categories, Monthly, Trend, People)
  ├── /api/reports       (Report Summary, CSV Export)
  ├── /api/users         (Profile, Password, Custom Categories)
  └── /api/admin         (Platform Stats & User Directory)
        │
        ▼
MongoDB Atlas (User-Isolated Collections + Compound Indexes)
```

---

## Screenshots

> Add screenshots to `docs/screenshots/` when presenting or deploying.

- **Dashboard (Desktop & Mobile):** `docs/screenshots/dashboard.png`
- **People & Money Tracker:** `docs/screenshots/people-tracker.png`
- **Budgets & Alerts:** `docs/screenshots/budgets.png`
- **Analytics Hub:** `docs/screenshots/analytics.png`

---

## Local Installation & Setup

### Prerequisites
- **Node.js** v20+ (tested on v22)
- **MongoDB** (MongoDB Atlas connection string or local MongoDB server)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/chakrinalam/Expense-Tracker.git
cd Expense-Tracker

cd backend
npm install

cd ../frontend
npm install
```

### 2. Environment Variables
Copy the example files (never commit `.env` files to GitHub):

**`backend/.env`** (see `backend/.env.example`):
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/expenseflow
JWT_SECRET=replace_with_a_long_random_64_char_secret
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
```

**`frontend/.env`** (see `frontend/.env.example`):
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Run Locally
```bash
# Terminal 1 — Backend API
cd backend
npm run dev

# Terminal 2 — Frontend Vite Dev Server
cd frontend
npm run dev
```
Open `http://localhost:5173`. Register a new user account via `/register`.

*(Optional dev seeding: set `SEED_USER_EMAIL` and `SEED_USER_PASSWORD` in `backend/.env` and run `npm run seed` in `backend/`.)*

---

## Database Models & Backup Guidance

- **`User`:** `name`, `email`, `password` (bcrypt hash), `role` (`user`/`admin`), `isActive`, `currency` (`INR`), `customExpenseCategories`, `customIncomeCategories`.
- **`Transaction`:** `userId`, `type` (`income`/`expense`), `amountPaise` (integer), `amount`, `category`, `description`, `date`, `paymentMethod`, `merchant`, `source`, `notes`, `recurringId`, `recurringPeriodKey`, `clientMutationId`.
- **`Budget`:** `userId`, `category`, `isOverall`, `amountPaise`, `amount`, `month`, `year` (unique index per user/category/month/year).
- **`Person`:** `userId`, `name`, `phone`, `email`, `notes`.
- **`LendingRecord` & `BorrowingRecord`:** `userId`, `personId`, `amountPaise`, `amount`, `date`, `paymentMethod`, `purpose`, `notes`, `clientMutationId`.
- **`Repayment`:** `userId`, `personId`, `direction` (`receivable`/`payable`), `amountPaise`, `amount`, `date`, `paymentMethod`, `notes`, `allowAdvance`, `clientMutationId`.
- **`RecurringTransaction`:** `userId`, `type`, `amountPaise`, `amount`, `category`, `description`, `frequency` (`daily`/`weekly`/`monthly`/`yearly`), `startDate`, `endDate`, `nextRunDate`, `lastGeneratedAt`, `isActive`.
- **`AuditLog`:** Immutable change history (`entityType`, `entityId`, `personId`, `action`, `summary`, `before`, `after`).

### Backup Guidance
- On **MongoDB Atlas** (M0 free tier), use `mongodump --uri="$MONGODB_URI" --out=./backups/$(date +%F)` on a scheduled cron or export periodic CSV/PDF reports from the **Reports** page.
- On paid Atlas clusters (M10+), enable Cloud Backups with point-in-time recovery.

---

## API Documentation

### Health & Auth
- `GET /api/health` — Server & MongoDB connectivity check
- `POST /api/auth/register` — Register account (`name`, `email`, `password`)
- `POST /api/auth/login` — Login & receive JWT
- `POST /api/auth/logout` — Logout acknowledgement
- `GET /api/auth/me` — Current authenticated user profile

### Transactions (`/api/transactions`)
- `GET /api/transactions` — List transactions (`type`, `category`, `paymentMethod`, `search`, `startDate`, `endDate`, `sortBy`, `sortOrder`, `page`, `limit`)
- `GET /api/transactions/categories` — Default + user custom categories
- `POST /api/transactions` — Create income or expense (supports `clientMutationId` deduplication)
- `GET /api/transactions/:id` | `PUT /api/transactions/:id` | `DELETE /api/transactions/:id`

### People & Money Tracker (`/api/people`)
- `GET /api/people` — List people with computed receivables/payables (`search`, `status`, `startDate`, `endDate`)
- `POST /api/people` — Create person
- `GET /api/people/:id` | `PUT /api/people/:id` | `DELETE /api/people/:id?force=true`
- `POST /api/people/lending` | `PUT /api/people/lending/:id` | `DELETE /api/people/lending/:id`
- `POST /api/people/borrowing` | `PUT /api/people/borrowing/:id` | `DELETE /api/people/borrowing/:id`
- `POST /api/people/repayments` | `PUT /api/people/repayments/:id` | `DELETE /api/people/repayments/:id`
- `GET /api/people/audit` — Audit trail logs

### Budgets (`/api/budgets`)
- `GET /api/budgets?month=M&year=YYYY` — Overall & category budgets with spent/remaining/alerts
- `GET /api/budgets/history?months=6` — Historical monthly budget performance
- `POST /api/budgets` | `PUT /api/budgets/:id` | `DELETE /api/budgets/:id`

### Recurring (`/api/recurring`)
- `GET /api/recurring` | `POST /api/recurring` | `PUT /api/recurring/:id` | `DELETE /api/recurring/:id`
- `PATCH /api/recurring/:id/toggle` — Pause or resume schedule
- `POST /api/recurring/process` — Process due rules idempotently

### Analytics, Reports, Users & Admin
- `GET /api/analytics/summary`, `/categories`, `/monthly`, `/trend`, `/people`
- `GET /api/reports/summary`, `GET /api/reports/export/csv`
- `GET /api/users/profile`, `PUT /api/users/profile`, `PUT /api/users/password`
- `GET /api/admin/stats`, `/users`, `/analytics` *(Admin only)*

---

## Testing Instructions

### Backend Unit & Supertest API Tests
```bash
cd backend
npm test
```
Covers paise math, available balance accounting, budget alerts, Rahul partial repayment ledger, Zod schemas, auth/transaction/people/budget/recurring Supertest APIs, and cross-user isolation against `mongodb-memory-server`.

### Frontend Unit Tests
```bash
cd frontend
npm test
```

### End-to-End Tests (Playwright)
First-time browser setup:
```bash
cd frontend
npx playwright install chromium
```
Run E2E suite (automatically starts isolated test backend + Vite frontend):
```bash
cd frontend
npm run test:e2e
```

---

## CI/CD with GitHub Actions

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

Runs automatically on `push` and `pull_request` to `main`/`master`:
1. Installs backend & frontend dependencies (`npm ci`)
2. Runs frontend linting (`oxlint`)
3. Runs backend unit & Supertest API tests (with MongoDB 7 service container)
4. Runs frontend unit tests (`vitest`)
5. Builds frontend for production (`vite build`)
6. Runs Playwright E2E tests and uploads the Playwright HTML report artifact

### GitHub Repository Secrets / Variables
- **Optional Secret:** `JWT_SECRET` (workflow uses an ephemeral test secret if unset)
- **Optional Variable:** `VITE_API_URL` (defaults to `http://localhost:5000/api` for CI builds)

---

## Deployment Guide

### 1. Database: MongoDB Atlas
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user and configure Network Access (restrict IPs where possible, or allow Render outbound IPs / `0.0.0.0/0`).
3. Copy your `MONGODB_URI` connection string.

### 2. Backend: Render
1. Create a Web Service on [Render](https://render.com) with Root Directory `backend` (or use `backend/render.yaml`).
2. Build Command: `npm install` | Start Command: `npm start`
3. Health Check Path: `/api/health`
4. Set Environment Variables:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your_atlas_uri>`
   - `JWT_SECRET=<strong_random_secret>`
   - `JWT_EXPIRE=7d`
   - `CLIENT_URL=<your_vercel_frontend_url>` (comma-separated if multiple)

### 3. Frontend: Vercel
1. Import repository in [Vercel](https://vercel.com) with Root Directory `frontend`.
2. Framework Preset: **Vite** (`frontend/vercel.json` handles SPA routing & `/sw.js` cache headers).
3. Set Environment Variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`.

### Hosting Limitations (Free Tier)
- **Render Free Plan:** Spins down after ~15 minutes of inactivity, causing a 30–60 second cold start on the first API request, and background `setInterval` timers pause while asleep. You can pair Render with an external cron ping to `/api/health` or trigger `npm run process-recurring` via a scheduled job.
- **MongoDB Atlas M0:** 512 MB storage limit and shared CPU/RAM.
- **Vercel Hobby:** Bandwidth and serverless execution limits apply for non-commercial personal use.

---

## Installing & Using on Android (PWA)

1. Open your deployed Vercel URL (or local LAN HTTPS URL) in **Google Chrome** on Android.
2. Tap the **⋮** browser menu and select **Add to Home screen** / **Install app**.
3. Launch **ExpenseFlow** from your home screen in standalone app mode.
4. Use the bottom navigation bar (`Home`, `Transactions`, `People`, `Budgets`, `Profile`) and the floating **Quick Add (`+`)** button to record expenses, income, or money lent/repaid in seconds — even offline!

---

## Future Improvements
- Receipt image upload/OCR attachment support
- Automated daily email/push reminders for upcoming recurring bills and overdue receivables
- Multi-account/wallet tracking (Cash, Bank, UPI wallets)
- Automated external cron trigger for recurring rules when hosted on sleeping free-tier servers
