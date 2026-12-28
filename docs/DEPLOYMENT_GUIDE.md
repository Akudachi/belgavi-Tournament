# Deployment Guide — Belgavi Battlegrounds

This guide walks through deploying the full stack:
1. **Supabase** (PostgreSQL + Google OAuth + RLS)
2. **Render** (Node.js + Express backend + Brevo/Resend HTTPS emails)
3. **Vercel** (React + Vite + Tailwind + Framer Motion frontend)

---

## 0. Before Deploying: Replace Placeholders
1. **Payment QR code**: Replace `public/assets/payment-qr.jpg` if you ever change your UPI QR image (or set `VITE_PAYMENT_QR_URL` and optional `VITE_PAYMENT_UPI_ID` in Vercel).
2. **Rules & Match Timings**: Replace the placeholder entries in:
   - `src/lib/constants.js` (`RULES_PLACEHOLDERS`, `MATCH_TIMING_PLACEHOLDERS`)
   - `supabase/seed.sql` (`rules_sections`, `match_timings`)

---

## 1. Supabase Setup (Database + Google Sign-In)
1. Create a new Supabase project.
2. Open **SQL Editor** and run these files in order:
   1. `supabase/schema.sql`
   2. `supabase/policies.sql`
   3. `supabase/seed.sql`
3. Open **Authentication → Providers → Google**:
   - Enable Google Sign-In using your Google Cloud OAuth Client ID & Secret.
   - Add your Supabase callback URL (`https://<PROJECT_REF>.supabase.co/auth/v1/callback`) inside Google Cloud Console.
4. Open **Authentication → URL Configuration**:
   - **Site URL**: `https://YOUR_VERCEL_DOMAIN.vercel.app`
   - **Redirect URLs**:
     - `http://localhost:5173/**`
     - `https://YOUR_VERCEL_DOMAIN.vercel.app/**`
5. Copy these values from **Project Settings → API**:
   - `Project URL` → `SUPABASE_URL` / `VITE_SUPABASE_URL`
   - `anon public key` → `SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY`
   - `service_role secret key` → `SUPABASE_SERVICE_ROLE_KEY` (**Render server ONLY!**)

---

## 2. Email Provider Setup (HTTPS API — NOT SMTP)
Choose **Brevo** OR **Resend**:
- **Brevo** (recommended): Create a Brevo account → verify your sender email/domain → copy your API key from **SMTP & API → API Keys** → set `EMAIL_PROVIDER=brevo` and `BREVO_API_KEY`.
- **Resend**: Create a Resend account → verify your domain → copy your API key → set `EMAIL_PROVIDER=resend` and `RESEND_API_KEY`.

---

## 3. Render Backend Deployment (`server/`)
1. Push this repo to GitHub.
2. On Render, click **New → Web Service** and connect the repository.
3. Configure:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/health`
4. Add Environment Variables on Render:
   ```env
   PORT=4000
   NODE_ENV=production
   FRONTEND_URL=https://YOUR_VERCEL_DOMAIN.vercel.app
   ALLOWED_ORIGINS=https://YOUR_VERCEL_DOMAIN.vercel.app
   SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
   EMAIL_PROVIDER=brevo
   BREVO_API_KEY=YOUR_BREVO_API_KEY
   RESEND_API_KEY=YOUR_RESEND_API_KEY
   EMAIL_FROM_NAME=Team Farretic Esports
   EMAIL_FROM_ADDRESS=noreply@yourdomain.com
   EMAIL_REPLY_TO=noreply@yourdomain.com
   MAX_TEAMS=34
   REGISTRATION_CLOSES_AT=2027-01-13T23:59:59+05:30
   ```
5. Deploy and verify `https://YOUR_RENDER_SERVICE.onrender.com/health` returns `{"ok": true, ...}`.

---

## 4. Vercel Frontend Deployment
1. On Vercel, click **Add New Project** and import the same GitHub repository.
2. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `.` (repo root)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add **public** Environment Variables on Vercel:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   VITE_API_BASE_URL=https://YOUR_RENDER_SERVICE.onrender.com
   VITE_PAYMENT_QR_URL=/assets/payment-qr.jpg
   VITE_PAYMENT_UPI_ID=
   ```
   > **CRITICAL:** Never add `SUPABASE_SERVICE_ROLE_KEY`, `BREVO_API_KEY`, or `RESEND_API_KEY` to Vercel!
4. Deploy! `vercel.json` automatically configures SPA routing and long-term immutable caching for `/assets/*`.

---

## 5. Promote Admin & Smoke Test Checklist
1. Follow `docs/ADMIN_SETUP.md` to promote your Google account to `admin`.
2. Visit the site → verify the Loading Screen pings `/health`, rotates the 5 quotes every 3 seconds, and shows **Enter site** after 8 seconds.
3. Verify NO admin link appears anywhere in the navbar, footer, or mobile menu.
4. Test registering a team → verify `Pending` status, slot count decreases (`33/34`), and confirmation email logs in `/admin → Email Logs`.
5. Test duplicate team name / UTR / UID rejection.
6. Test `/admin` → Confirm / Reject (with reason) → verify email logs & Retry button.
7. Test Group A/B assignment, Lock, CSV Export, and Match Score entry (verify incomplete entry is blocked, total auto-calculates, Provisional shows until Match 3, and Group Stage locks once LCQ has saved scores).
