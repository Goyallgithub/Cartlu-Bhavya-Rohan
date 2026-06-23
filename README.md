# CartLu

Hyper-local fruit & vegetable marketplace connecting Delhi customers with nearby hawkers. CartLu is a discovery and communication layer — no payment processing, no complex logistics.

**Brand color:** `#F58308`

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth (phone OTP) |
| Real-time | Supabase Realtime |
| Frontend | React + Vite + Tailwind CSS |
| Location | Google Maps API (optional) |

## Project Structure

```
cartlu/
├── backend/          # Express API
├── frontend/         # React web MVP (RN-portable hooks/services)
└── README.md
```

## Quick start (no Supabase / no Google Maps)

Leave Supabase env vars blank — the backend auto-switches to **dev mode** with an in-memory store.

```bash
# Terminal 1 — backend
cd backend && npm install && npm run dev

# Terminal 2 — frontend
cd frontend && npm install && npm run dev
```

Open http://localhost:5173

| Dev mode | Value |
|----------|-------|
| OTP | `123456` (any 10-digit phone) |
| Demo vendor | Ramu's Sabzi Cart (pre-seeded near Delhi) |
| Chat | Polls every 3s (no Supabase Realtime needed) |
| New vendors | Auto-verified in dev mode |

Restart the backend after pulling these changes if it was already running.

## Setup (production / Supabase)

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Enable **Phone Auth** in Authentication → Providers
3. Run the SQL migration in `backend/src/db/migrations/001_schema.sql` via the SQL Editor
4. Enable Realtime on the `messages` table (included in migration)

### 2. Backend

```bash
cd backend
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
npm install
npm run dev
```

API runs at `http://localhost:3001`

### 3. Frontend

```bash
cd frontend
cp .env.example .env
# Fill in VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_URL
npm install
npm run dev
```

App runs at `http://localhost:5173`

## Environment Variables

### Backend (`backend/.env`)

```
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
TWILIO_ACCOUNT_SID=          # configured in Supabase for OTP
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
GOOGLE_MAPS_API_KEY=
PORT=3001
```

### Frontend (`frontend/.env`)

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_API_URL=http://localhost:3001
VITE_GOOGLE_MAPS_KEY=
```

## Auth Flow

1. User enters phone → OTP sent via Supabase Auth
2. OTP verified → JWT session returned
3. New user → role selection (customer / vendor)
4. Profile saved → routed to role-based dashboard

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/send-otp` | Send OTP |
| POST | `/api/auth/verify-otp` | Verify OTP |
| POST | `/api/auth/complete-profile` | Set name, role, location |
| GET | `/api/vendors/nearby` | Nearby verified vendors |
| GET | `/api/vendors/:id` | Vendor profile + products |
| PUT | `/api/vendors/profile` | Update vendor profile |
| PUT | `/api/vendors/products` | Bulk update inventory |
| GET | `/api/products` | Master product list |
| GET/POST | `/api/chats` | List / create chats |
| GET/POST | `/api/chats/:id/messages` | Messages |
| POST | `/api/orders` | Create order |
| PUT | `/api/orders/:id/status` | Update order status |
| GET | `/api/billing/plan` | Customer plan info |
| GET | `/api/admin/vendors` | Admin: vendor queue |

## Billing Logic

- **Monthly plan:** ₹89/month → 8 orders included, then ₹12/order overage
- **Pay-per-order:** ₹12 per delivered order
- Fee recorded in `transactions` on order delivery
- Monthly order count resets on the 1st (cron job in backend)

## Creating an Admin User

After signing up via OTP, manually set `user_type = 'admin'` in the Supabase `users` table for your account.

## Deployment

- **Frontend:** Vercel (`npm run build` → deploy `frontend/dist`)
- **Backend:** Railway or Render (set env vars, `npm start`)

## React Native Portability

Business logic lives in `frontend/src/hooks/` and `frontend/src/lib/`. Components avoid direct DOM APIs — swap React Router for React Navigation when porting to RN.
