# Watamu Dishes — Fullstack (Phases 1–4 complete)

A working fullstack platform for **Watamu Dishes**, a restaurant in Nanyuki, Kenya. All four phases from
the original project brief are built and tested: auth & menu management, ordering & M-Pesa payments,
reservations & loyalty, and manager reporting.

This is real, running code, not a static mockup. Every flow described below was exercised live against
this exact codebase before packaging — including firing two concurrent requests at the same table/slot
to confirm the Redis lock actually prevents a double-booking, not just that the code compiles.

---

## What's included, by layer

**Backend** (`/backend`) — Node.js + Express + TypeScript
- JWT authentication (register/login) with bcrypt password hashing
- Role-based access control: `GUEST`, `STAFF`, `MANAGER`, `OWNER`
- Menu items CRUD — public reads, staff-protected writes, manager+ deletes, availability toggle ("86" a
  dish)
- Order pipeline priced entirely server-side, `PENDING → CONFIRMED → PREPARING → READY → COMPLETED`
- M-Pesa Daraja STK Push integration with a mock mode for local dev, plus the real Safaricom callback
  contract
- Live order broadcasting via WebSocket (`/ws/orders`)
- **Redis-backed table locking** for reservations, so two guests can't both book the same table/slot
- SMS/email confirmations (mocked, same pattern as M-Pesa)
- Loyalty points, awarded automatically when an order is completed
- Manager-only analytics endpoint (revenue, top dishes, no-show rate)
- SQLite via Drizzle ORM: a local file in development, a hosted Turso database in production
  (`src/db/client.ts`)

**Frontend** (`/frontend`) — React + TypeScript + Vite + Tailwind CSS v4
- Public site: home, live menu with filters, location page, reservation booking flow
- Cart (persisted to localStorage) → checkout → live order-status page
- Guest account page: order history + loyalty points/tier
- Staff: kitchen display (live ticker), menu admin, front-of-house reservations
- Manager/owner: reporting dashboard with a revenue chart and top dishes
- Design system: deep forest green + ember orange palette, Fraunces/DM Sans/Space Mono type system, and
  a signature rotated "market-stamp" price badge
- SEO: meta tags, Open Graph, `Schema.org Restaurant` structured data, `robots.txt`, `sitemap.xml`
- Accessibility: skip-to-content link, `aria-label`s on icon-only controls, `prefers-reduced-motion`
  support

---

## What each phase actually added

**Phase 1 — Foundation:** auth, database schema, menu CRUD, public menu page, admin login.

**Phase 2 — Ordering & payments:** cart, checkout, M-Pesa Daraja STK Push (mocked for local dev), the
order status pipeline, and a live WebSocket-driven kitchen display.

**Phase 3 — Reservations & loyalty:** `src/services/tableLock.ts` takes an atomic Redis `SET NX PX` lock
the moment a guest picks a table, before anything touches the database. Verified live in this build: two
simultaneous hold requests for the same table+slot returned one success and one `409 Conflict`, and the
losing request's table disappeared from `/reservations/availability` immediately. If a guest abandons
checkout, the lock expires on its own in 3 minutes — no cleanup job required. On top of that: SMS/email
booking confirmations (mocked), and loyalty points (1 per KSh 100 spent, auto-tiered
bronze/silver/gold/platinum) awarded when an order reaches `COMPLETED`.

**Phase 4 — Reporting & polish:** `GET /analytics/summary` (manager/owner only) computes revenue,
order count, average ticket, revenue-by-day, and top dishes from real order data — verified against two
completed test orders before packaging. Plus the SEO and accessibility pass described above.

---

## Running it locally

You'll need the **backend** and the **frontend** running at once. **Redis** is optional locally: without
it, table holds are kept in the backend's memory. In production, set `REDIS_URL` if you run more than one
backend instance.

### 1. Redis (optional locally)

```bash
redis-server
```

(Install via `apt-get install redis-server` on Debian/Ubuntu, `brew install redis` on macOS, or run the
official Docker image — `docker run -p 6379:6379 redis`.)

### 2. Backend

```bash
cd backend
npm install
npm run db:push     # creates the SQLite database from the schema
npm run seed         # populates 12 Kenyan menu items, 6 tables, and a demo owner account
npm run dev           # starts the API on http://localhost:4000
```

Demo owner login (created by the seed script):
```
email:    owner@watamudishes.co.ke
password: ChangeMe123!
```

### 3. Frontend

In a third terminal:

```bash
cd frontend
npm install
npm run dev   # starts the site on http://localhost:5173
```

The frontend proxies `/api/*` to the backend; the WebSocket connects to the backend directly on port
4000 (see `orderSocketUrl()` in `src/api/orders.ts`).

### 4. Try the full loop

1. **Order**: `/menu` → add dishes → checkout → "Simulate M-Pesa payment" → watch it move through
   `/kitchen` in real time as staff advance it
2. **Reserve**: `/reservations` → pick a date/time/party size → check availability → hold a table (you
   have 3 minutes to complete the booking) → confirm → check `/staff/reservations` as the owner
3. **Loyalty**: after an order reaches `COMPLETED`, log in as that guest and visit `/account` to see
   points added automatically
4. **Reports**: log in as the demo owner and visit `/reports` for revenue, top dishes, and reservation
   no-show rate

---

## Environment variables

`backend/.env` is optional locally and is not committed — these are the defaults:

```
DATABASE_URL="file:./dev.db"
JWT_SECRET="dev-only-secret-change-me-in-production"
JWT_EXPIRES_IN="7d"
PORT=4000
CORS_ORIGIN="http://localhost:5173"

MPESA_MOCK=true
MPESA_ENV=sandbox
MPESA_CONSUMER_KEY=
MPESA_CONSUMER_SECRET=
MPESA_SHORTCODE=174379
MPESA_PASSKEY=
MPESA_CALLBACK_URL=https://your-public-url.example.com/payments/mpesa/callback

REDIS_URL=redis://localhost:6379
NOTIFY_MOCK=true
```

**Going live with real M-Pesa payments:**
1. Register a Daraja app at [developer.safaricom.co.ke](https://developer.safaricom.co.ke) and get your
   consumer key, consumer secret, shortcode, and passkey
2. Set `MPESA_MOCK=false` and fill in those four values
3. Set `MPESA_CALLBACK_URL` to a publicly reachable HTTPS URL that routes to
   `POST /payments/mpesa/callback` on your deployed backend
4. Switch `MPESA_ENV` to `production` once you've tested against the sandbox

**Going live with real SMS/email:** set `NOTIFY_MOCK=false` and wire real credentials into
`src/services/notifications.ts` (Africa's Talking for SMS, Resend/SendGrid for email — the call sites
don't need to change).

## Deploying

The website runs on Vercel, the backend on [Render](https://render.com) (set up by `render.yaml`), and the
database on [Turso](https://turso.tech), which is hosted SQLite. All three have free plans.

1. In Turso, create a database, then copy its URL (`libsql://…`) and create an auth token for it with
   read and write access.
2. In Render, choose **New → Blueprint**, connect this repository, and fill in the values it asks for:
   - `DATABASE_URL` and `DATABASE_AUTH_TOKEN`: the URL and token from Turso
   - `OWNER_EMAIL` and `OWNER_PASSWORD`: your owner login (at least 12 characters, not the demo password)
3. When the service is live, copy its address (`https://….onrender.com`) and check that `/health` answers.
4. Route the website's API calls to it: in `frontend/vercel.json`, add this as the **first** entry in
   `rewrites`, using your own service's address:

   ```json
   { "source": "/api/:path*", "destination": "https://YOUR-SERVICE.onrender.com/:path*" }
   ```

On every start the backend applies any new migrations in `backend/drizzle`, adds the starter dishes and
tables only if there are none, and sets the owner login from `OWNER_EMAIL` and `OWNER_PASSWORD`. To change
the owner's password, change it in Render and redeploy. After editing `src/db/schema.ts`, run
`npm run db:generate` and commit the new migration.

**The free plan sleeps.** After 15 minutes without visitors the backend stops, and the next visitor waits about
a minute for it to wake. Set `plan: starter` in `render.yaml` to keep it always on (paid).

**It starts in test mode.** While `MPESA_MOCK` is `true`, guests can mark their own orders as paid, so don't
take real orders until M-Pesa is live (above).

---

## Architecture notes worth knowing

- **Prisma → Drizzle**: the original brief specified Prisma, but its engine binaries download from a
  domain that was unreachable in the environment this was built in. Drizzle ORM does the same job
  (type-safe SQL, SQLite-to-Postgres portability) with no external binary dependency.
- **Server-side pricing**: order totals are always computed from the database at order-creation time,
  never trusted from the client — a tampered checkout request can't discount a dish.
- **Redis locks, not DB locks, for reservations**: the hold needs to expire automatically if a guest
  abandons the flow. A plain database row would need a separate cleanup job to avoid permanently
  blocking a table; Redis's `PX` expiry does it for free.
- **Denormalized order line items**: order items are stored as a JSON blob on the order row rather than
  a separate join table. This keeps a historical record of exact prices/names at time of purchase (a
  later menu price change doesn't rewrite old orders) at the cost of not being able to query "all orders
  containing dish X" directly in SQL — the analytics endpoint parses the JSON in application code
  instead. A join-table refactor is straightforward if that query pattern becomes important at scale.

---

## What's left (beyond the original brief's four phases)

Everything in the brief is built. Natural next steps for a real launch:
- Wire real M-Pesa/SMS credentials (all one-line-per-service changes,
  described above)
- CMS integration (Sanity/Strapi) so non-technical staff can edit menu copy without a deploy
- Payment reconciliation job matching M-Pesa receipts against bank settlement reports
- Automated tests (the flows in this README were verified manually during development — a CI test suite
  covering the order pipeline and reservation locking would be the highest-value addition before
  production traffic)
