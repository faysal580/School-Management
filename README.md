# School360 EIMS

React + Vite + TypeScript + Tailwind + Supabase, deployed on Cloudflare.

## 1. Supabase (SQL Editor, run in this order)
1. `supabase/01_schema.sql`
2. `supabase/02_seed.sql`
3. `supabase/04_rls_indexes_triggers.sql`
4. `supabase/03_membership.sql` — first create a user in Authentication → Users, then replace `<YOUR_AUTH_USER_UUID>` with its UUID.

## 2. Local run
```bash
cp .env.example .env     # fill in URL + anon key
npm install
npm run dev
```

## 3. Cloudflare (Workers & Pages, connected to GitHub)
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Build variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

Never put the `service_role` key in the frontend.

## Roadmap
Dashboard ✅ · Students list/add ✅ · Teachers · Attendance · Fees · Result · Payroll · Accounts · SMS …
