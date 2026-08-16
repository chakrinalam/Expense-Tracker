# ExpenseFlow 💳 — Cloud-Based Personal Expense Tracker

> **Subtitle:** Production-Quality Full-Stack Personal Finance & Expense Management System

---

## 🌟 Overview
**ExpenseFlow** is a full-stack, cloud-based personal expense tracking application designed for college demonstration and real-world deployment. Built using **React, Vite, Node.js, Express, and MongoDB Atlas**, it enables users to track income and expenses, set monthly category budgets with live warning indicators, view interactive analytical charts, and generate downloadable financial reports. It includes role-based access control (User and Admin roles) with a dedicated Admin Command Center.

---

## 🚀 Key Features

### 👤 User Capabilities
- **Authentication & Security:** Secure Registration, Login, Logout with JWT authentication and bcrypt password hashing.
- **Financial Dashboard:** Live summary cards showing Total Balance, Total Income, Total Expenses, Net Savings, spending trend chart, income vs expense comparison bar chart, and recent transaction log.
- **Transaction Management (CRUD):** Full CRUD for transactions with type (Income/Expense), category, amount, date picker, payment method (Cash, UPI, Credit Card, Debit Card, Bank Transfer), description, and optional notes.
- **Search, Filter & Sort:** Instant multi-field search (description, category, notes), filter by transaction type, category, date range, and payment method, plus sorting by date and amount.
- **Budget Management:** Set monthly budget thresholds per expense category. Visual progress bars calculate spent percentage and automatically display warning banners when usage exceeds 80% or 100%.
- **Analytics Hub:** Interactive charts powered by Recharts (Pie chart category breakdown, Bar chart monthly comparison, Area chart 30-day spending trend) with customizable date range filters.
- **Financial Reports:** Comprehensive monthly financial summaries with single-click report generation and TXT/document download.
- **Profile Management:** Update personal profile (Name, Email) and change password with current password verification.
- **Dark Mode Support:** Smooth theme toggling (Light/Dark) persisted in `localStorage`.

### 🛡️ Admin Capabilities
- **Admin Dashboard:** System-wide aggregated statistics (Total Users, Total Transactions, Total Income, Total Expenses, Active Users 24h, Most Popular Expense Category).
- **Global Charts:** Interactive visual analytics for user registration growth trends and system-wide monetary flow.
- **User Directory:** Full user table displaying registered accounts, email addresses, assigned roles, creation timestamps, and active status.

---

## 🛠️ Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend Framework** | React 19 + Vite |
| **Styling & Icons** | Tailwind CSS v4 + Vanilla CSS Design Tokens + Lucide React |
| **Charts & Visualization** | Recharts |
| **Notifications** | React Hot Toast |
| **HTTP Client** | Axios (with Request/Response Interceptors) |
| **Backend Runtime** | Node.js + Express.js REST API |
| **Database** | MongoDB Atlas / MongoDB Local (via Mongoose ODM) |
| **Security & Auth** | JWT (JSON Web Tokens), bcryptjs, Helmet, CORS |

---

## 🏗️ System Architecture

```
User (Browser / Mobile)
        │
        ▼
 React SPA (Vite + React Router DOM)
        │  [AXIOS HTTP + JWT Bearer Header]
        ▼
 Express REST API (Node.js)
  ├── /api/auth          (Register, Login, Me)
  ├── /api/transactions  (CRUD, Search, Filters)
  ├── /api/budgets       (Category Budgets, Spending Calc)
  ├── /api/analytics     (Summary, Categories, Trends)
  ├── /api/users         (Profile, Password)
  └── /api/admin         (System Stats, User Directory)
        │
        ▼
 MongoDB Atlas (Cloud-Hosted Mongo Database)
```

---

## 📂 Project Structure

```
expenseflow/
├── backend/
│   ├── src/
│   │   ├── config/          # Database connection setup
│   │   ├── controllers/     # Route logic (auth, tx, budget, analytics, admin)
│   │   ├── middleware/      # JWT auth, admin guard, error handling
│   │   ├── models/          # Mongoose Schemas (User, Transaction, Budget)
│   │   ├── routes/          # Express Router declarations
│   │   ├── utils/           # Database seed script
│   │   └── server.js        # Express app entry point
│   ├── .env.example
│   ├── package.json
│   └── render.yaml          # Render deployment config
│
├── frontend/
│   ├── public/
│   │   └── favicon.svg      # ExpenseFlow logo favicon
│   ├── src/
│   │   ├── components/      # Reusable UI (Sidebar, Topbar, AppLayout, TransactionModal, ProtectedRoute)
│   │   ├── context/         # AuthContext, ThemeContext
│   │   ├── pages/           # Landing, Login, Register, Dashboard, Transactions, Budgets, Analytics, Reports, Profile, Admin
│   │   ├── services/        # Axios client & API service wrapper
│   │   ├── utils/           # Currency/Date formatters & category helpers
│   │   ├── App.jsx          # Route definitions & Toaster
│   │   ├── index.css        # Full design system & Tailwind CSS imports
│   │   └── main.jsx         # React root mounting
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json          # Vercel SPA routing config
│   └── vite.config.js
│
├── README.md
└── .gitignore
```

---

## 🔑 Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Normal User (Demo)** | `demo@expenseflow.com` | `Demo@12345` |
| **System Administrator** | `admin@expenseflow.com` | `Admin@12345` |

*Note: The login page includes a quick "Click to fill Demo credentials" button for effortless testing.*

---

## ⚡ Running Locally

### Prerequisites
- **Node.js:** v18+ 
- **MongoDB:** MongoDB Atlas connection string OR local MongoDB server (`mongodb://127.0.0.1:27017/expenseflow`).

### 1. Clone & Setup Backend
```bash
cd backend
npm install
```

Create `.env` inside `backend/`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/expenseflow
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=30d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Seed initial demo data & admin account:
```bash
npm run seed
```

Start the backend server:
```bash
npm run dev   # or npm start
```

### 2. Setup Frontend
Open a new terminal:
```bash
cd frontend
npm install
```

Create `.env` inside `frontend/`:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend dev server:
```bash
npm run dev
```

Visit **`http://localhost:5173`** in your web browser.

---

## 📡 API Documentation

### Auth Routes (`/api/auth`)
- `POST /api/auth/register` — Register a new account
- `POST /api/auth/login` — Sign in and receive JWT token
- `GET /api/auth/me` — Retrieve current authenticated user profile

### Transaction Routes (`/api/transactions`)
- `GET /api/transactions` — Get transactions (supports `search`, `type`, `category`, `startDate`, `endDate`, `paymentMethod`, `sortBy`, `page`, `limit`)
- `POST /api/transactions` — Create new transaction
- `GET /api/transactions/:id` — Get single transaction
- `PUT /api/transactions/:id` — Update transaction
- `DELETE /api/transactions/:id` — Delete transaction

### Budget Routes (`/api/budgets`)
- `GET /api/budgets?month=M&year=YYYY` — Get category budgets with live spent calculations
- `POST /api/budgets` — Create or upsert monthly category budget
- `PUT /api/budgets/:id` — Update budget amount
- `DELETE /api/budgets/:id` — Delete budget

### Analytics Routes (`/api/analytics`)
- `GET /api/analytics/summary?period=this_month` — Get high-level balance, income, expense, savings stats
- `GET /api/analytics/categories?period=this_month` — Get expense totals grouped by category
- `GET /api/analytics/monthly` — Get 12-month income vs expense breakdown
- `GET /api/analytics/trend` — Get 30-day daily spending trend

### User Profile Routes (`/api/users`)
- `GET /api/users/profile` — Fetch user details
- `PUT /api/users/profile` — Update name or email
- `PUT /api/users/password` — Change password

### Admin Routes (`/api/admin`) *(Admin Guard Required)*
- `GET /api/admin/stats` — Aggregate platform statistics
- `GET /api/admin/users` — List all registered user accounts
- `GET /api/admin/analytics` — Global monthly system analytics

---

## ☁️ Deployment Guide

### Database: MongoDB Atlas
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Add a Database User under **Database Access**.
3. Allow network access (`0.0.0.0/0`) under **Network Access**.
4. Obtain the connection string `mongodb+srv://<user>:<password>@cluster0.mongodb.net/expenseflow?retryWrites=true&w=majority`.

### Backend: Render
1. Connect GitHub repository to [Render](https://render.com).
2. Create a new **Web Service** selecting the `backend` directory.
3. Build Command: `npm install`
4. Start Command: `node src/server.js`
5. Environment Variables:
   - `MONGODB_URI`: *Your MongoDB Atlas URI*
   - `JWT_SECRET`: *Random secure string*
   - `CLIENT_URL`: *Your deployed Vercel frontend URL*

### Frontend: Vercel
1. Connect GitHub repository to [Vercel](https://vercel.com).
2. Set Root Directory to `frontend`.
3. Framework Preset: **Vite**.
4. Environment Variables:
   - `VITE_API_URL`: *Your deployed Render backend URL (e.g. `https://expenseflow-api.onrender.com/api`)*

---

## 🖼️ Screenshots

> *(Screenshots can be placed in `assets/screenshots/` and linked below for college presentations)*

- **Landing Page:** `[Insert Screenshot Here]`
- **User Dashboard:** `[Insert Screenshot Here]`
- **Budget Management:** `[Insert Screenshot Here]`
- **Analytics Hub:** `[Insert Screenshot Here]`
- **Admin Command Center:** `[Insert Screenshot Here]`

---

## 🔮 Future Enhancements
- [ ] Export transactions to CSV / PDF format
- [ ] Recurring expense scheduler (subscriptions, monthly bills)
- [ ] Multi-currency selection with live exchange rates
- [ ] PWA (Progressive Web App) offline support

---

## 📜 License
This project is open-source and available for educational and academic demonstration purposes.
