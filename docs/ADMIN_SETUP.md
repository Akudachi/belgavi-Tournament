# Admin Setup Guide — Belgavi Battlegrounds

The admin dashboard lives at `/admin`. **There is no admin button or link anywhere on the public website**, and `/admin` is strictly protected on both the frontend (`ProtectedRoute`) and the Express backend (`requireAuth` + `requireAdmin`), backed by PostgreSQL Row Level Security (`public.is_admin()`).

## Step 1: Create the Admin Account via Google Sign-In
1. Open the deployed site and click **Login** (or visit `/login`).
2. Sign in with the Google email address you want to use as the tournament admin.
3. On first sign-in, the database trigger `handle_new_user()` automatically creates a row in `public.profiles` with `role = 'captain'`.

## Step 2: Promote the Account to `admin` in Supabase SQL Editor
Run this SQL in **Supabase Dashboard → SQL Editor** (replace the email with your exact Google address):

```sql
update public.profiles
set role = 'admin', updated_at = now()
where email = lower('YOUR_ADMIN_EMAIL@gmail.com');
```

Verify the update:
```sql
select id, email, role from public.profiles where role = 'admin';
```

## Step 3: Access `/admin`
1. Sign out and sign back in (or refresh the page so `AuthContext` fetches the updated profile role).
2. Type `https://YOUR_DOMAIN.vercel.app/admin` directly into your browser address bar.
3. Confirm you see:
   - Total / Pending / Confirmed / Rejected / Slots Left KPIs
   - **Teams & Approvals** (search, inspect phone/UTR/UIDs, Confirm, Reject with reason)
   - **Groups A / B & Export** (17 each, manual or random auto-assign, lock, CSV export)
   - **Match Scores** (select stage + match 1–3, WWCD, kills, position points, auto total, lock)
   - **Email Logs** (status, attempts, error details, Retry button)

## Security Rules to Follow
- **Never** grant `role = 'admin'` to players or unverified accounts.
- Captains cannot update `profiles.role` themselves because RLS policy `profiles_update_own_non_role` blocks role changes.
- Room ID and Password must **never** be stored on the website — share them strictly in the official WhatsApp group to confirmed teams only.
- Keep `SUPABASE_SERVICE_ROLE_KEY`, `BREVO_API_KEY`, and `RESEND_API_KEY` strictly in Render environment variables — never commit them to Git or put them in Vercel `VITE_*` variables.
